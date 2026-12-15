import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import {
  COMMISSION_SOURCE_LABEL,
  COMMISSION_STATUS_STYLE,
  INCOME_LABEL,
  ORDER_STATUS_STYLE,
  PAYMENT_METHOD_LABEL,
  SOURCE_LABEL,
  dateOnly,
  dateTime,
  moneyExact,
  titleCase,
} from '../utils/orders'

const REFERRAL_SOURCE_LABEL = {
  joining: 'Joining link',
  package: 'Package link',
}

function StatCard({ label, value, hint, tone = 'default' }) {
  const valueTone =
    tone === 'warning' ? 'text-amber-700' : tone === 'success' ? 'text-emerald-700' : 'text-slate-900'
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-1.5 text-2xl font-extrabold tracking-tight ${valueTone}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

function Pill({ children, className }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${className}`}>{children}</span>
  )
}

function Section({ title, hint, action, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">{title}</h2>
          {hint ? <p className="mt-0.5 text-xs text-slate-500">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value || '—'}</p>
    </div>
  )
}

function EmptyRow({ colSpan, title, hint }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-10 text-center">
        <p className="text-sm font-semibold text-slate-700">{title}</p>
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      </td>
    </tr>
  )
}

function AffiliateHistory() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .get(`/api/admin/leaderboard-visibility/${userId}`)
      .then((response) => {
        if (active) setData(response.data)
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load this person')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [userId])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <p className="text-lg font-semibold text-slate-900">{error || 'Person not found'}</p>
        <Link
          to="/leaderboard-visibility"
          className="mt-5 inline-flex rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to leaderboard
        </Link>
      </div>
    )
  }

  const { person, referrer, totals, byIncomeType, orders, referrals, commissions, kyc, referrerChanges } = data
  const place = [person.state, person.country].filter(Boolean).join(', ')

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/leaderboard-visibility"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m14 6-6 6 6 6" />
          </svg>
          Leaderboard
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{person.fullName || 'Unnamed'}</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {person.email}
              {person.phone ? ` · ${person.phone}` : ''}
              {person.knowledgePackage ? ` · ${person.knowledgePackage}` : ' · No package yet'}
            </p>
            <p className="mt-1 text-sm text-slate-500">Joined {dateOnly(person.joinedAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {person.active ? (
              <Pill className="bg-emerald-50 text-emerald-700 ring-emerald-100">Account active</Pill>
            ) : (
              <Pill className="bg-amber-50 text-amber-800 ring-amber-100">Account disabled</Pill>
            )}
            {person.hidden ? (
              <Pill className="bg-amber-50 text-amber-800 ring-amber-100">Hidden from board</Pill>
            ) : (
              <Pill className="bg-emerald-50 text-emerald-700 ring-emerald-100">Visible on board</Pill>
            )}
            <Link
              to={`/commissions/earners/${person.id}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Adjust commissions
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Commission earned"
          value={moneyExact(totals.earned)}
          hint={`${totals.earnedCount} credited entries · payable balance`}
          tone="success"
        />
        <StatCard
          label="Paid for packages"
          value={moneyExact(totals.paid)}
          hint={`${totals.paidCount} paid ${totals.paidCount === 1 ? 'order' : 'orders'}`}
        />
        <StatCard
          label="Payment still pending"
          value={moneyExact(totals.pending)}
          hint={`${totals.pendingCount} open ${totals.pendingCount === 1 ? 'order' : 'orders'}`}
          tone={totals.pending > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="People they referred"
          value={totals.referrals}
          hint="Direct referrals only"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Account" hint="Details saved from the day they joined.">
          <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
            <Detail label="Referral code" value={person.referralCode} />
            <Detail label="Package" value={person.knowledgePackage || 'None yet'} />
            <Detail label="Place" value={place} />
            <Detail label="PIN code" value={person.pinCode} />
            <Detail label="Manager" value={[person.managerName, person.managerPhone].filter(Boolean).join(' · ')} />
            <Detail label="Promo / coupon" value={[person.promoCode, person.couponCode].filter(Boolean).join(' · ')} />
            <Detail label="GST on the account" value={person.hasGst ? 'Yes' : 'No'} />
            <Detail label="Joined" value={dateTime(person.joinedAt)} />
          </div>
        </Section>

        <Section title="Who referred them" hint="The person whose link they used, and what that person earned from them.">
          <div className="px-5 py-4">
            {referrer ? (
              <button
                type="button"
                onClick={() => navigate(`/leaderboard-visibility/${referrer.id}`)}
                className="w-full rounded-xl border border-slate-200 px-4 py-4 text-left transition hover:border-brand-200 hover:bg-brand-50/40"
              >
                <p className="text-base font-extrabold text-slate-900">{referrer.name || 'Unnamed'}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {referrer.email}
                  {referrer.phone ? ` · ${referrer.phone}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {referrer.referralCode || 'No code'}
                  {referrer.knowledgePackage ? ` · ${referrer.knowledgePackage}` : ''}
                  {person.referralSource ? ` · ${REFERRAL_SOURCE_LABEL[person.referralSource] || person.referralSource}` : ''}
                </p>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  Earned from this person: {moneyExact(referrer.earnedFromThisPerson)}
                  <span className="ml-2 font-medium text-slate-500">
                    {referrer.entriesFromThisPerson} {referrer.entriesFromThisPerson === 1 ? 'entry' : 'entries'}
                  </span>
                </p>
              </button>
            ) : (
              <p className="text-sm text-slate-500">Nobody referred this person. They joined without a referral link.</p>
            )}
            {referrerChanges.length ? (
              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                {referrerChanges.map((change) => (
                  <li key={change.id} className="text-xs leading-5 text-slate-500">
                    <span className="font-semibold text-slate-700">{dateOnly(change.createdAt)}.</span> Referrer changed
                    from {change.oldName || 'none'} to {change.newName || '—'}
                    {change.byName ? ` by ${change.byName}` : ''}. {change.reason}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Section>
      </div>

      {byIncomeType.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {byIncomeType.map((item) => (
            <div key={item.incomeType} className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {INCOME_LABEL[item.incomeType] || titleCase(item.incomeType)}
              </p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{moneyExact(item.amount)}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {item.entries} credited {item.entries === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          ))}
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Reversed</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">{moneyExact(totals.reversed)}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {totals.reversedCount} {totals.reversedCount === 1 ? 'entry' : 'entries'} removed from the balance
            </p>
          </div>
        </div>
      ) : null}

      {totals.external > 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          External earnings of {moneyExact(totals.external)} are shown on their dashboard only. That amount is not part
          of the commission earned above and is not owed.
        </p>
      ) : null}

      <Section title="Packages they bought" hint="What this person paid, from the first order to the latest.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Package</th>
                <th className="px-4 py-3 text-right font-semibold">Paid</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <EmptyRow colSpan={5} title="No orders yet" hint="A package purchase will show up here." />
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/orders/${order.id}`)}
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{order.orderNumber}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{SOURCE_LABEL[order.source] || titleCase(order.source)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{order.packageName}</p>
                      {order.upgradeFromPackage ? (
                        <p className="mt-0.5 text-xs text-slate-500">Upgrade from {order.upgradeFromPackage}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">{moneyExact(order.grossAmount)}</td>
                    <td className="px-4 py-3">
                      <Pill className={ORDER_STATUS_STYLE[order.status] || 'bg-slate-100 text-slate-600 ring-slate-200'}>
                        {titleCase(order.status)}
                      </Pill>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {titleCase(order.paymentStatus)}
                        {order.paymentMethod ? ` · ${PAYMENT_METHOD_LABEL[order.paymentMethod] || order.paymentMethod}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{dateTime(order.paidAt || order.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Referral history"
        hint="People who joined with this person's code, what they paid, and the commission this person earned from each of them."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Person</th>
                <th className="px-4 py-3 font-semibold">Package</th>
                <th className="px-4 py-3 text-right font-semibold">They paid</th>
                <th className="px-4 py-3 text-right font-semibold">Commission earned</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {referrals.length === 0 ? (
                <EmptyRow colSpan={5} title="No referrals yet" hint="People who use this referral code will show up here." />
              ) : (
                referrals.map((referral) => (
                  <tr
                    key={referral.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/leaderboard-visibility/${referral.id}`)}
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{referral.fullName || '—'}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {referral.email}
                        {referral.phone ? ` · ${referral.phone}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{referral.knowledgePackage || 'No package yet'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">{moneyExact(referral.paidAmount)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {moneyExact(referral.commissionEarned)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{dateOnly(referral.joinedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Commission history"
        hint="Every earning from the day they joined. Reversed entries stay in the list so the record is complete. Bank payouts are not stored separately — commission earned is the payable balance."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">From</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 text-right font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {commissions.length === 0 ? (
                <EmptyRow colSpan={5} title="No commission yet" hint="Earnings appear when someone in their line buys a package." />
              ) : (
                commissions.map((entry) => {
                  const reversed = entry.status === 'reversed'
                  return (
                    <tr key={entry.id} className={entry.source === 'external' ? 'bg-amber-50/50' : ''}>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {dateTime(entry.earnedAt)}
                        {reversed && entry.reversedAt ? <p className="mt-0.5">Reversed {dateTime(entry.reversedAt)}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {entry.source === 'external' ? 'External earnings' : entry.buyer?.name || '—'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {entry.orderId ? (
                            <Link to={`/orders/${entry.orderId}`} className="text-brand-700 hover:underline">
                              {entry.orderNumber || 'Order'}
                            </Link>
                          ) : (
                            entry.packageName || COMMISSION_SOURCE_LABEL[entry.source] || '—'
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-700">{INCOME_LABEL[entry.incomeType] || titleCase(entry.incomeType)}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {entry.packageName || COMMISSION_SOURCE_LABEL[entry.source] || '—'}
                          {entry.commissionPercent != null ? ` · ${entry.commissionPercent}%` : ''}
                        </p>
                        {entry.notes || entry.reverseReason ? (
                          <p className="mt-0.5 text-xs text-slate-400">{entry.notes || entry.reverseReason}</p>
                        ) : null}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          reversed ? 'text-slate-400 line-through' : entry.amount < 0 ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {moneyExact(entry.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <Pill className={COMMISSION_STATUS_STYLE[entry.status] || 'bg-slate-100 text-slate-600 ring-slate-200'}>
                          {titleCase(entry.status)}
                        </Pill>
                        {entry.source === 'external' && !reversed ? (
                          <p className="mt-1 text-[11px] font-semibold text-amber-700">Not payable</p>
                        ) : null}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Payout details" hint="Bank details they submitted for a payout. Full numbers stay on the KYC page.">
        <div className="px-5 py-4">
          {kyc.submitted ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail label="Account holder" value={kyc.accountHolderName} />
              <Detail label="Bank" value={[kyc.bankName, kyc.branch].filter(Boolean).join(' · ')} />
              <Detail label="IFSC" value={kyc.ifscCode} />
              <Detail label="Account" value={kyc.accountEnding} />
              <Detail label="UPI" value={kyc.upi || 'Not added'} />
              <Detail label="PAN" value={kyc.panEnding} />
              <Detail label="Aadhaar" value={kyc.aadhaarEnding} />
              <Detail label="Submitted" value={dateTime(kyc.submittedAt)} />
              <div className="flex items-end">
                <Link to="/kyc" className="text-sm font-semibold text-brand-700 hover:underline">
                  Open KYC submissions
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">KYC is not submitted, so there is no bank account on file for a payout.</p>
          )}
        </div>
      </Section>

    </div>
  )
}

export default AffiliateHistory
