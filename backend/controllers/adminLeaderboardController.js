const { query } = require('../config/db')

const isUuid = (val) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || '').trim())

const mapAffiliate = (row) => ({
  id: row.id,
  fullName: row.full_name || '',
  email: row.email || '',
  phone: row.phone || '',
  referralCode: row.referral_code || '',
  knowledgePackage: row.knowledge_package || '',
  hidden: Boolean(row.leaderboard_hidden),
  totalEarned: Number(row.total_earned || 0),
  createdAt: row.created_at,
})

const listLeaderboardVisibility = async (req, res) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase()
    const visibility = String(req.query.visibility || 'all').trim().toLowerCase()
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 20))

    const params = []
    const clauses = [`COALESCE(u.role, 'student') <> 'admin'`]

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      clauses.push(`(
        LOWER(COALESCE(u.full_name, '')) LIKE $${idx} OR
        LOWER(COALESCE(u.email, '')) LIKE $${idx} OR
        LOWER(COALESCE(u.phone, '')) LIKE $${idx} OR
        LOWER(COALESCE(u.referral_code, '')) LIKE $${idx}
      )`)
    }

    if (visibility === 'hidden') {
      clauses.push(`u.leaderboard_hidden = TRUE`)
    } else if (visibility === 'visible') {
      clauses.push(`COALESCE(u.leaderboard_hidden, FALSE) = FALSE`)
    }

    const whereClause = `WHERE ${clauses.join(' AND ')}`

    const countResult = await query(
      `SELECT COUNT(*)::int AS count FROM users u ${whereClause}`,
      params,
    )
    const total = countResult.rows[0]?.count || 0

    const statsResult = await query(
      `SELECT
         COUNT(*) FILTER (WHERE COALESCE(leaderboard_hidden, FALSE) = FALSE)::int AS visible,
         COUNT(*) FILTER (WHERE leaderboard_hidden = TRUE)::int AS hidden
       FROM users
       WHERE COALESCE(role, 'student') <> 'admin'`,
    )
    const stats = statsResult.rows[0] || { visible: 0, hidden: 0 }

    params.push(pageSize)
    const limitIdx = params.length
    params.push((page - 1) * pageSize)
    const offsetIdx = params.length

    const result = await query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.phone,
         u.referral_code,
         u.knowledge_package,
         u.leaderboard_hidden,
         u.created_at,
         COALESCE((
           SELECT SUM(e.amount)::NUMERIC
           FROM affiliate_earnings e
           WHERE e.user_id = u.id AND e.status = 'credited' AND e.source <> 'external'
         ), 0) AS total_earned
       FROM users u
       ${whereClause}
       ORDER BY u.leaderboard_hidden DESC, total_earned DESC, u.full_name ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params,
    )

    return res.json({
      affiliates: result.rows.map(mapAffiliate),
      total,
      page,
      pageSize,
      stats: {
        visible: stats.visible || 0,
        hidden: stats.hidden || 0,
      },
    })
  } catch (error) {
    console.error('List leaderboard visibility error:', error.message)
    return res.status(500).json({ message: 'Could not load leaderboard visibility' })
  }
}

const updateLeaderboardVisibility = async (req, res) => {
  try {
    const userId = String(req.params.userId || '').trim()
    if (!isUuid(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }

    if (typeof req.body.hidden !== 'boolean') {
      return res.status(400).json({ message: 'Send hidden as true or false' })
    }

    const result = await query(
      `UPDATE users
       SET leaderboard_hidden = $1
       WHERE id = $2 AND COALESCE(role, 'student') <> 'admin'
       RETURNING
         id,
         full_name,
         email,
         phone,
         referral_code,
         knowledge_package,
         leaderboard_hidden,
         created_at`,
      [req.body.hidden, userId],
    )

    const row = result.rows[0]
    if (!row) {
      return res.status(404).json({ message: 'Affiliate not found' })
    }

    const earnedResult = await query(
      `SELECT COALESCE(SUM(amount), 0)::NUMERIC AS total_earned
       FROM affiliate_earnings
       WHERE user_id = $1 AND status = 'credited' AND source <> 'external'`,
      [userId],
    )

    return res.json({
      affiliate: mapAffiliate({
        ...row,
        total_earned: earnedResult.rows[0]?.total_earned || 0,
      }),
    })
  } catch (error) {
    console.error('Update leaderboard visibility error:', error.message)
    return res.status(500).json({ message: 'Could not update leaderboard visibility' })
  }
}

const maskTail = (value, keep = 4) => {
  const text = String(value || '').replace(/\s/g, '')
  if (!text) return ''
  if (text.length <= keep) return text
  return `•••• ${text.slice(-keep)}`
}

const moneyNumber = (value) => Number(value || 0)

const getAffiliateHistory = async (req, res) => {
  try {
    if (!isUuid(req.params.userId)) return res.status(404).json({ message: 'Person not found' })

    const personResult = await query(
      `SELECT
         u.id, u.full_name, u.email, u.phone, u.country, u.state, u.pin_code,
         u.knowledge_package, u.promo_code, u.coupon_code, u.has_gst,
         u.referral_code, u.referral_source, u.referred_by, u.manager_name, u.manager_phone,
         u.leaderboard_hidden, u.is_active, u.disabled_at, u.created_at,
         r.full_name AS referrer_name, r.email AS referrer_email, r.phone AS referrer_phone,
         r.referral_code AS referrer_code, r.knowledge_package AS referrer_package
       FROM users u
       LEFT JOIN users r ON r.id = u.referred_by
       WHERE u.id = $1 AND COALESCE(u.role, 'student') <> 'admin'`,
      [req.params.userId],
    )
    const person = personResult.rows[0]
    if (!person) return res.status(404).json({ message: 'Person not found' })

    const [orders, payments, earnings, income, commissions, referrals, kyc, changes, referrerCommission] =
      await Promise.all([
        query(
          `SELECT id, order_number, package_name, gross_amount, net_amount, gst_amount,
                  discount_amount, status, payment_status, payment_method, source,
                  paid_at, created_at, upgrade_from_package, commission_total
           FROM orders
           WHERE user_id = $1
           ORDER BY created_at DESC`,
          [person.id],
        ),
        query(
          `SELECT
             COALESCE(SUM(gross_amount) FILTER (WHERE status = 'paid' OR payment_status = 'captured'), 0) AS paid,
             COUNT(*) FILTER (WHERE status = 'paid' OR payment_status = 'captured')::int AS paid_count,
             COALESCE(SUM(gross_amount) FILTER (WHERE status = 'pending' AND payment_status <> 'captured'), 0) AS pending,
             COUNT(*) FILTER (WHERE status = 'pending' AND payment_status <> 'captured')::int AS pending_count
           FROM orders
           WHERE user_id = $1`,
          [person.id],
        ),
        query(
          `SELECT
             COALESCE(SUM(amount) FILTER (WHERE status = 'credited' AND source <> 'external'), 0) AS earned,
             COUNT(*) FILTER (WHERE status = 'credited' AND source <> 'external')::int AS earned_count,
             COALESCE(SUM(amount) FILTER (WHERE status = 'reversed' AND source <> 'external'), 0) AS reversed,
             COUNT(*) FILTER (WHERE status = 'reversed' AND source <> 'external')::int AS reversed_count,
             COALESCE(SUM(amount) FILTER (WHERE status = 'credited' AND source = 'external'), 0) AS external,
             COUNT(*) FILTER (WHERE status = 'credited' AND source = 'external')::int AS external_count
           FROM affiliate_earnings
           WHERE user_id = $1`,
          [person.id],
        ),
        query(
          `SELECT income_type,
                  COALESCE(SUM(amount) FILTER (WHERE status = 'credited'), 0) AS amount,
                  COUNT(*) FILTER (WHERE status = 'credited')::int AS entries
           FROM affiliate_earnings
           WHERE user_id = $1 AND source <> 'external'
           GROUP BY income_type`,
          [person.id],
        ),
        query(
          `SELECT e.id, e.amount, e.package_name, e.income_type, e.commission_percent, e.status, e.source,
                  e.notes, e.reverse_reason, e.earned_at, e.reversed_at, e.order_id,
                  o.order_number,
                  b.id AS buyer_id, b.full_name AS buyer_name, b.email AS buyer_email
           FROM affiliate_earnings e
           LEFT JOIN orders o ON o.id = e.order_id
           LEFT JOIN users b ON b.id = e.buyer_id
           WHERE e.user_id = $1
           ORDER BY e.earned_at DESC`,
          [person.id],
        ),
        query(
          `SELECT
             u.id, u.full_name, u.email, u.phone, u.referral_code, u.knowledge_package,
             u.created_at, COALESCE(u.is_active, TRUE) AS is_active,
             COALESCE(paid.gross, 0) AS paid_gross,
             COALESCE(paid.orders, 0)::int AS paid_orders,
             COALESCE(earn.amount, 0) AS commission_earned
           FROM users u
           LEFT JOIN LATERAL (
             SELECT
               SUM(gross_amount) FILTER (WHERE status = 'paid' OR payment_status = 'captured') AS gross,
               COUNT(*) FILTER (WHERE status = 'paid' OR payment_status = 'captured') AS orders
             FROM orders
             WHERE user_id = u.id
           ) paid ON TRUE
           LEFT JOIN LATERAL (
             SELECT SUM(amount) FILTER (WHERE status = 'credited' AND source <> 'external') AS amount
             FROM affiliate_earnings
             WHERE user_id = $1 AND buyer_id = u.id
           ) earn ON TRUE
           WHERE u.referred_by = $1
           ORDER BY u.created_at DESC`,
          [person.id],
        ),
        query(
          `SELECT account_holder_name, bank_account_number, ifsc_code, bank_name, branch, upi,
                  aadhaar_number, pan_number, submitted_at
           FROM user_kyc
           WHERE user_id = $1`,
          [person.id],
        ),
        query(
          `SELECT c.id, c.reason, c.created_at,
                  old.full_name AS old_name, old.referral_code AS old_code,
                  neu.full_name AS new_name, neu.referral_code AS new_code,
                  admin.full_name AS by_name
           FROM referrer_changes c
           LEFT JOIN users old ON old.id = c.old_referrer_id
           LEFT JOIN users neu ON neu.id = c.new_referrer_id
           LEFT JOIN users admin ON admin.id = c.created_by
           WHERE c.user_id = $1
           ORDER BY c.created_at DESC`,
          [person.id],
        ),
        person.referred_by
          ? query(
              `SELECT COALESCE(SUM(amount) FILTER (WHERE status = 'credited' AND source <> 'external'), 0) AS amount,
                      COUNT(*) FILTER (WHERE status = 'credited' AND source <> 'external')::int AS entries
               FROM affiliate_earnings
               WHERE user_id = $1 AND buyer_id = $2`,
              [person.referred_by, person.id],
            )
          : Promise.resolve({ rows: [{ amount: 0, entries: 0 }] }),
      ])

    const pay = payments.rows[0]
    const earned = earnings.rows[0]
    const kycRow = kyc.rows[0]
    const fromReferrer = referrerCommission.rows[0]

    return res.json({
      person: {
        id: person.id,
        fullName: person.full_name || '',
        email: person.email || '',
        phone: person.phone || '',
        country: person.country || '',
        state: person.state || '',
        pinCode: person.pin_code || '',
        knowledgePackage: person.knowledge_package || '',
        promoCode: person.promo_code || '',
        couponCode: person.coupon_code || '',
        hasGst: Boolean(person.has_gst),
        referralCode: person.referral_code || '',
        referralSource: person.referral_source || '',
        managerName: person.manager_name || '',
        managerPhone: person.manager_phone || '',
        hidden: Boolean(person.leaderboard_hidden),
        active: person.is_active !== false,
        disabledAt: person.disabled_at || null,
        joinedAt: person.created_at,
      },
      referrer: person.referred_by
        ? {
            id: person.referred_by,
            name: person.referrer_name || '',
            email: person.referrer_email || '',
            phone: person.referrer_phone || '',
            referralCode: person.referrer_code || '',
            knowledgePackage: person.referrer_package || '',
            earnedFromThisPerson: moneyNumber(fromReferrer?.amount),
            entriesFromThisPerson: fromReferrer?.entries || 0,
          }
        : null,
      totals: {
        earned: moneyNumber(earned.earned),
        earnedCount: earned.earned_count,
        reversed: moneyNumber(earned.reversed),
        reversedCount: earned.reversed_count,
        external: moneyNumber(earned.external),
        externalCount: earned.external_count,
        paid: moneyNumber(pay.paid),
        paidCount: pay.paid_count,
        pending: moneyNumber(pay.pending),
        pendingCount: pay.pending_count,
        referrals: referrals.rows.length,
      },
      byIncomeType: income.rows.map((item) => ({
        incomeType: item.income_type,
        amount: moneyNumber(item.amount),
        entries: item.entries,
      })),
      orders: orders.rows.map((row) => ({
        id: row.id,
        orderNumber: row.order_number,
        packageName: row.package_name,
        grossAmount: moneyNumber(row.gross_amount),
        netAmount: moneyNumber(row.net_amount),
        gstAmount: moneyNumber(row.gst_amount),
        discountAmount: moneyNumber(row.discount_amount),
        status: row.status,
        paymentStatus: row.payment_status,
        paymentMethod: row.payment_method || '',
        source: row.source,
        paidAt: row.paid_at,
        createdAt: row.created_at,
        upgradeFromPackage: row.upgrade_from_package || '',
        commissionTotal: moneyNumber(row.commission_total),
      })),
      referrals: referrals.rows.map((row) => ({
        id: row.id,
        fullName: row.full_name || '',
        email: row.email || '',
        phone: row.phone || '',
        referralCode: row.referral_code || '',
        knowledgePackage: row.knowledge_package || '',
        joinedAt: row.created_at,
        active: row.is_active !== false,
        paidAmount: moneyNumber(row.paid_gross),
        paidOrders: row.paid_orders,
        commissionEarned: moneyNumber(row.commission_earned),
      })),
      commissions: commissions.rows.map((row) => ({
        id: row.id,
        amount: moneyNumber(row.amount),
        packageName: row.package_name || '',
        incomeType: row.income_type,
        commissionPercent: row.commission_percent != null ? Number(row.commission_percent) : null,
        status: row.status || 'credited',
        source: row.source || 'sale',
        notes: row.notes || '',
        reverseReason: row.reverse_reason || '',
        earnedAt: row.earned_at,
        reversedAt: row.reversed_at,
        orderId: row.order_id || null,
        orderNumber: row.order_number || '',
        buyer: row.buyer_id
          ? { id: row.buyer_id, name: row.buyer_name || '', email: row.buyer_email || '' }
          : null,
      })),
      kyc: kycRow
        ? {
            submitted: true,
            accountHolderName: kycRow.account_holder_name,
            bankName: kycRow.bank_name,
            branch: kycRow.branch,
            ifscCode: kycRow.ifsc_code,
            upi: kycRow.upi || '',
            accountEnding: maskTail(kycRow.bank_account_number),
            panEnding: maskTail(kycRow.pan_number),
            aadhaarEnding: maskTail(kycRow.aadhaar_number),
            submittedAt: kycRow.submitted_at,
          }
        : { submitted: false },
      referrerChanges: changes.rows.map((row) => ({
        id: row.id,
        reason: row.reason,
        createdAt: row.created_at,
        oldName: row.old_name || '',
        oldCode: row.old_code || '',
        newName: row.new_name || '',
        newCode: row.new_code || '',
        byName: row.by_name || '',
      })),
    })
  } catch (error) {
    console.error('Affiliate history error:', error.message)
    return res.status(500).json({ message: 'Could not load this person\'s history' })
  }
}

module.exports = {
  listLeaderboardVisibility,
  updateLeaderboardVisibility,
  getAffiliateHistory,
}
