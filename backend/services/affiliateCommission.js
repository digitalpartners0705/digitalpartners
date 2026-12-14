const { query } = require('../config/db')
const { MAX_LEVEL, commissionBasisPackage, commissionForLevel, resolvePackage } = require('../data/commissions')

/**
 * One purchase pays up to three levels of the buyer's referral chain:
 * level 1 active, level 2 passive, level 3 second. Nothing above level 3.
 *
 * An upline only earns if they own a package. A skipped upline does not shift the
 * levels down, so the company retains that share.
 *
 * If the direct referrer owns a lower package than the one sold, every level is
 * paid from that referrer's package. The unpaid difference stays with the company.
 */
const creditCommission = async ({
  sponsorId,
  buyerId,
  packageName,
  basisPackageName,
  subtractBasisPackage = null,
  country,
  level,
  orderId = null,
}) => {
  const sold = resolvePackage(packageName)
  const commission = commissionForLevel(basisPackageName || packageName, level)
  if (!sold || !commission || !sponsorId || !buyerId || sponsorId === buyerId) return null

  // On a within-window upgrade, pay only what is left after the earlier package's commission.
  let amount = commission.amount
  if (subtractBasisPackage) {
    const alreadyPaid = commissionForLevel(subtractBasisPackage, level)
    amount = Math.round((amount - (alreadyPaid ? alreadyPaid.amount : 0)) * 100) / 100
  }
  if (!(amount > 0)) return null

  try {
    const result = await query(
      `INSERT INTO affiliate_earnings (
         user_id, buyer_id, amount, package_name, income_type,
         commission_percent, net_amount, country, order_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, amount, package_name, income_type, commission_percent, net_amount, order_id`,
      [
        sponsorId,
        buyerId,
        amount,
        sold.name,
        commission.incomeType,
        commission.commissionPercent,
        commission.netAmount,
        country || null,
        orderId,
      ],
    )
    return result.rows[0]
  } catch (error) {
    if (error.code === '23505') return null
    throw error
  }
}

const creditUplineCommissions = async ({
  buyerId,
  packageName,
  country,
  orderId = null,
  sponsorId = null,
  creditedAgainstPackage = null,
}) => {
  if (!resolvePackage(packageName)) return []

  const buyer = await query(
    `SELECT id, referred_by, country FROM users WHERE id = $1`,
    [buyerId],
  )
  const buyerRow = buyer.rows[0]
  if (!buyerRow) return []

  const saleCountry = country || buyerRow.country || null
  const visited = new Set([buyerRow.id])
  const credited = []

  // Admin can assign a sponsor for this sale when the buyer has no referrer.
  let uplineId = sponsorId || buyerRow.referred_by
  let basisPackageName = resolvePackage(packageName)?.name || packageName
  // When this sale is a within-window upgrade, subtract the earlier package's
  // commission so the chain only earns the top-up. The cap follows the direct referrer.
  let subtractBasisPackage = null

  if (uplineId) {
    const direct = await query(
      `SELECT knowledge_package FROM users WHERE id = $1`,
      [uplineId],
    )
    const referrerPackage = direct.rows[0]?.knowledge_package
    const basis = commissionBasisPackage(packageName, referrerPackage)
    if (basis) basisPackageName = basis.name
    if (creditedAgainstPackage) {
      const lowerBasis = commissionBasisPackage(creditedAgainstPackage, referrerPackage)
      if (lowerBasis) subtractBasisPackage = lowerBasis.name
    }
  }

  for (let level = 1; level <= MAX_LEVEL && uplineId; level += 1) {
    if (visited.has(uplineId)) break
    visited.add(uplineId)

    const upline = await query(
      `SELECT id, referred_by, knowledge_package FROM users WHERE id = $1`,
      [uplineId],
    )
    const uplineRow = upline.rows[0]
    if (!uplineRow) break

    if (resolvePackage(uplineRow.knowledge_package)) {
      const earning = await creditCommission({
        sponsorId: uplineRow.id,
        buyerId: buyerRow.id,
        packageName,
        basisPackageName,
        subtractBasisPackage,
        country: saleCountry,
        level,
        orderId,
      })
      if (earning) credited.push(earning)
    }

    uplineId = uplineRow.referred_by
  }

  return credited
}

module.exports = { creditCommission, creditUplineCommissions }
