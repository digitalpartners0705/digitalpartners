const { pool, query } = require('../config/db')

const MAX_PAGE_SIZE = 100
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const trimmed = (value) => String(value ?? '').trim()
const isUuid = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed(value))

const mapPerson = (row) => {
  if (!row) return null
  return {
    id: row.id,
    name: row.full_name || '',
    email: row.email || '',
    phone: row.phone || '',
    referralCode: row.referral_code || '',
    knowledgePackage: row.knowledge_package || '',
    active: row.is_active !== false,
  }
}

const phoneDigits = (value) => String(value || '').replace(/\D/g, '')

const mapChange = (row) => ({
  id: row.id,
  oldEmail: row.old_email,
  newEmail: row.new_email,
  oldPhone: row.old_phone || '',
  newPhone: row.new_phone || '',
  reason: row.reason || '',
  createdAt: row.created_at,
  person: {
    id: row.user_id,
    name: row.user_name || '',
    email: row.user_email || '',
    phone: row.user_phone || '',
    referralCode: row.user_code || '',
  },
  createdBy: row.created_by
    ? {
        id: row.created_by,
        name: row.admin_name || '',
      }
    : null,
})

const findPerson = async (identifier) => {
  const value = trimmed(identifier)
  if (!value) return null
  if (!isUuid(value)) return null
  const result = await query(
    `SELECT id, full_name, email, phone, referral_code, knowledge_package, role, is_active
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [value],
  )
  return result.rows[0] || null
}

const listEmailChanges = async (req, res) => {
  try {
    const search = trimmed(req.query.search).toLowerCase()
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(req.query.pageSize, 10) || 25))

    const params = []
    const clauses = []
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      clauses.push(`(
        LOWER(COALESCE(u.full_name, '')) LIKE $${idx} OR
        LOWER(COALESCE(u.email, '')) LIKE $${idx} OR
        LOWER(COALESCE(u.phone, '')) LIKE $${idx} OR
        LOWER(COALESCE(u.referral_code, '')) LIKE $${idx} OR
        LOWER(c.old_email) LIKE $${idx} OR
        LOWER(c.new_email) LIKE $${idx} OR
        LOWER(COALESCE(c.old_phone, '')) LIKE $${idx} OR
        LOWER(COALESCE(c.new_phone, '')) LIKE $${idx} OR
        LOWER(c.reason) LIKE $${idx}
      )`)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const joinSql = `
      FROM email_changes c
      JOIN users u ON u.id = c.user_id
      LEFT JOIN users admin ON admin.id = c.created_by
    `

    const countResult = await query(`SELECT COUNT(*)::int AS count ${joinSql} ${where}`, params)
    const total = countResult.rows[0]?.count || 0

    const statsResult = await query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (
           WHERE created_at >= date_trunc('day', NOW() AT TIME ZONE 'Asia/Kolkata')
             AT TIME ZONE 'Asia/Kolkata'
         )::int AS today
       FROM email_changes`,
    )
    const stats = statsResult.rows[0] || { total: 0, today: 0 }

    const listParams = [...params, pageSize, (page - 1) * pageSize]
    const rows = await query(
      `SELECT
         c.id, c.user_id, c.old_email, c.new_email, c.old_phone, c.new_phone, c.reason, c.created_by, c.created_at,
         u.full_name AS user_name, u.email AS user_email, u.phone AS user_phone, u.referral_code AS user_code,
         admin.full_name AS admin_name
       ${joinSql}
       ${where}
       ORDER BY c.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams,
    )

    return res.json({
      changes: rows.rows.map(mapChange),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      stats: { total: stats.total || 0, today: stats.today || 0 },
    })
  } catch (error) {
    console.error('List email changes error:', error.message)
    return res.status(500).json({ message: 'Could not load email changes' })
  }
}

const changeEmail = async (req, res) => {
  const client = await pool.connect()

  try {
    const reason = trimmed(req.body.reason)
    if (!reason) {
      return res.status(400).json({ message: 'Enter a reason for this change' })
    }
    if (reason.length > 500) {
      return res.status(400).json({ message: 'Keep the reason under 500 characters' })
    }

    const person = await findPerson(req.body.userId)
    if (!person) return res.status(404).json({ message: 'Person not found' })
    if (person.role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts are not changed from this page' })
    }

    const currentEmail = String(person.email || '').trim().toLowerCase()
    const currentPhone = trimmed(person.phone)
    const emailProvided = trimmed(req.body.email) !== ''
    const phoneProvided = trimmed(req.body.phone) !== ''
    const nextEmail = emailProvided ? trimmed(req.body.email).toLowerCase() : person.email
    const nextPhone = phoneProvided ? trimmed(req.body.phone) : currentPhone

    if (emailProvided && (!EMAIL_PATTERN.test(nextEmail) || nextEmail.length > 254)) {
      return res.status(400).json({ message: 'Enter a valid email address' })
    }
    if (phoneProvided) {
      const digits = phoneDigits(nextPhone)
      if (digits.length < 7 || digits.length > 15) {
        return res.status(400).json({ message: 'Enter a valid phone number' })
      }
    }

    const emailChanged = emailProvided && nextEmail !== currentEmail
    const phoneChanged = phoneDigits(nextPhone) !== phoneDigits(currentPhone)
    if (!emailChanged && !phoneChanged) {
      return res.status(400).json({ message: 'Change the email, the phone number, or both' })
    }

    if (emailChanged) {
      const takenEmail = await query(
        `SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2 LIMIT 1`,
        [nextEmail, person.id],
      )
      if (takenEmail.rows[0]) {
        return res.status(409).json({ message: 'An account with this email already exists' })
      }
    }

    if (phoneChanged) {
      const takenPhone = await query(
        `SELECT id FROM users
         WHERE regexp_replace(COALESCE(phone, ''), '[^0-9]', '', 'g') = $1 AND id <> $2
         LIMIT 1`,
        [phoneDigits(nextPhone), person.id],
      )
      if (takenPhone.rows[0]) {
        return res.status(409).json({ message: 'An account with this phone number already exists' })
      }
    }

    await client.query('BEGIN')

    const updated = await client.query(
      `UPDATE users
       SET email = $1,
           phone = $2
       WHERE id = $3 AND LOWER(email) = LOWER($4)
       RETURNING id, email, phone`,
      [nextEmail, nextPhone, person.id, person.email],
    )
    if (!updated.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: 'This account was just updated. Refresh and try again.' })
    }

    if (emailChanged) {
      await client.query(
        `UPDATE password_reset_otps
         SET consumed_at = NOW()
         WHERE user_id = $1 AND consumed_at IS NULL`,
        [person.id],
      )
    }

    const audit = await client.query(
      `INSERT INTO email_changes (user_id, old_email, new_email, old_phone, new_phone, reason, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, created_at`,
      [person.id, person.email, nextEmail, currentPhone, nextPhone, reason, req.user.id],
    )

    await client.query('COMMIT')

    const savedPhone = updated.rows[0].phone || nextPhone
    return res.json({
      message: emailChanged
        ? 'Updated. The person signs in with the new email and the same password.'
        : 'Phone number updated.',
      change: {
        id: audit.rows[0].id,
        createdAt: audit.rows[0].created_at,
        oldEmail: person.email,
        newEmail: nextEmail,
        oldPhone: currentPhone,
        newPhone: savedPhone,
        reason,
        person: mapPerson({ ...person, email: nextEmail, phone: savedPhone }),
      },
    })
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // Transaction already closed.
    }
    if (error.code === '23505') {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }
    console.error('Change email error:', error.message)
    return res.status(500).json({ message: 'Could not change the email' })
  } finally {
    client.release()
  }
}

module.exports = {
  listEmailChanges,
  changeEmail,
}
