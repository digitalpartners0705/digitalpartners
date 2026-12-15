import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { dateTime } from '../utils/orders'

const fieldClass =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500'
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500'

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

function PersonPicker({ value, onChange }) {
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    const onClick = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    const term = search.trim()
    if (term.length < 2) {
      setResults([])
      return undefined
    }
    let active = true
    setSearching(true)
    const timer = setTimeout(() => {
      api
        .get('/api/admin/referrer-changes/affiliates', { params: { search: term } })
        .then((response) => {
          if (active) setResults(response.data.users || [])
        })
        .catch(() => {
          if (active) setResults([])
        })
        .finally(() => {
          if (active) setSearching(false)
        })
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search])

  return (
    <div ref={boxRef}>
      <p className={labelClass}>Person</p>
      <p className="mt-1 text-xs text-slate-500">Search the account whose login email should change.</p>
      {value ? (
        <div className="mt-1.5 flex items-start justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{value.name || value.email}</p>
            <p className="truncate text-xs text-slate-600">
              {value.email}
              {value.referralCode ? ` · ${value.referralCode}` : ''}
              {value.phone ? ` · ${value.phone}` : ''}
            </p>
            {value.knowledgePackage ? (
              <p className="mt-1 text-[11px] font-medium text-slate-500">{value.knowledgePackage}</p>
            ) : (
              <p className="mt-1 text-[11px] font-medium text-slate-500">No package yet</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="shrink-0 text-xs font-semibold text-brand-700 hover:underline"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search name, email, phone, or referral code"
            className={fieldClass}
            autoFocus
          />
          {open && search.trim().length >= 2 ? (
            <div className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {searching ? (
                <p className="px-3 py-2.5 text-sm text-slate-500">Searching…</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-slate-500">No account matches that search.</p>
              ) : (
                results.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      onChange(user)
                      setSearch('')
                      setOpen(false)
                    }}
                    className="block w-full px-3 py-2.5 text-left hover:bg-slate-50"
                  >
                    <p className="text-sm font-semibold text-slate-900">{user.name || user.email}</p>
                    <p className="text-xs text-slate-500">
                      {user.email}
                      {user.referralCode ? ` · ${user.referralCode}` : ''}
                    </p>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

function ChangeValue({ from, to }) {
  if (!from && !to) return <span className="text-slate-400">—</span>
  if (!to || from === to) return <span className="text-slate-400">Unchanged</span>
  return (
    <span>
      <span className="text-slate-500">{from}</span>
      <span className="mx-1.5 text-slate-400">→</span>
      <span className="font-semibold text-slate-900">{to}</span>
    </span>
  )
}

function ChangeEmailModal({ onClose, onChanged }) {
  const [person, setPerson] = useState(null)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, saving])

  const save = async (event) => {
    event.preventDefault()
    if (!person || saving) return
    setSaving(true)
    setError('')
    try {
      const response = await api.post('/api/admin/email-changes', {
        userId: person.id,
        email: email.trim(),
        phone: phone.trim(),
        reason: reason.trim(),
      })
      onChanged(response.data.change)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change the email')
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto p-4 py-10">
      <button type="button" className="fixed inset-0 cursor-pointer bg-slate-900/40" aria-label="Close" onClick={() => !saving && onClose()} />
      <form onSubmit={save} className="relative w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Change email or phone</h2>
          <p className="mt-1 text-sm text-slate-500">Leave a field blank to keep the current value. Fill one or both.</p>
        </div>
        <div className="space-y-4 px-5 py-4">
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          <PersonPicker value={person} onChange={setPerson} />
          {person ? (
            <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current email</p>
                <p className="mt-1 font-semibold text-slate-900">{person.email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current phone</p>
                <p className="mt-1 font-semibold text-slate-900">{person.phone || '—'}</p>
              </div>
            </div>
          ) : null}
          <label className={labelClass}>
            New email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Leave blank to keep the current email"
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            New phone number
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Leave blank to keep the current number"
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Reason
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              placeholder="Example: Person confirmed a new number on a call, or lost access to the old inbox"
              className={fieldClass}
              required
            />
          </label>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-950">
            <p className="font-semibold">What changes</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>A new email becomes the login and password-reset address. The password stays the same</li>
              <li>A new phone replaces the number on their account</li>
              <li>Orders already placed keep the email and phone that were on them at the time</li>
            </ul>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !person}
            className="cursor-pointer rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}

function ChangeEmailPage() {
  const [changes, setChanges] = useState([])
  const [stats, setStats] = useState({ total: 0, today: 0 })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [changing, setChanging] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/api/admin/email-changes', {
        params: { search: search.trim() || undefined, page, pageSize: 25 },
      })
      setChanges(response.data.changes || [])
      setStats((prev) => response.data.stats || prev)
      setTotal(response.data.total || 0)
      setTotalPages(response.data.totalPages || 1)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load email changes')
      setChanges([])
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    const timer = setTimeout(load, 200)
    return () => clearTimeout(timer)
  }, [load])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Email and phone</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Replace the email a person uses to sign in, their phone number, or both. They cannot change the email
            themselves. Tell them the new details after you save. Their password does not change.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNotice('')
            setChanging(true)
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          Change details
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Total changes" value={stats.total} hint="Email and phone updates saved from here" />
        <StatCard label="Changed today" value={stats.today} hint="Since midnight IST" />
        <StatCard label="Listed here" value={total} hint="Matching current search" />
      </div>

      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p> : null}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative w-full md:w-96">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search name, email, phone, or reason…"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-400"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm text-slate-700">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">When</th>
                <th className="px-4 py-3.5">Person</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    Loading…
                  </td>
                </tr>
              ) : changes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-base font-semibold text-slate-700">No email changes yet</p>
                    <p className="mt-1 text-sm text-slate-400">
                      {search ? 'Try a different search.' : 'Use “Change details” when someone needs a new email or phone number.'}
                    </p>
                  </td>
                </tr>
              ) : (
                changes.map((change) => (
                  <tr key={change.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {dateTime(change.createdAt)}
                      {change.createdBy?.name ? <p className="mt-0.5 text-slate-400">by {change.createdBy.name}</p> : null}
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/leaderboard-visibility/${change.person.id}`}
                        className="font-semibold text-slate-900 hover:text-brand-700 hover:underline"
                      >
                        {change.person.name || change.person.email || '—'}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {change.person.referralCode || 'No referral code'}
                        {change.person.phone ? ` · ${change.person.phone}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <ChangeValue from={change.oldEmail} to={change.newEmail} />
                    </td>
                    <td className="px-4 py-4">
                      <ChangeValue from={change.oldPhone} to={change.newPhone} />
                    </td>
                    <td className="px-5 py-4 text-xs leading-5 text-slate-500">{change.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
            <p>
              Page {page} of {totalPages} · {total} changes
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {changing ? (
        <ChangeEmailModal
          onClose={() => setChanging(false)}
          onChanged={(change) => {
            setChanging(false)
            setNotice(
              change.oldEmail !== change.newEmail && change.oldPhone !== change.newPhone
                ? `${change.person.name || 'This person'} now signs in with ${change.newEmail}. Phone is ${change.newPhone}.`
                : change.oldEmail !== change.newEmail
                  ? `${change.person.name || 'This person'} now signs in with ${change.newEmail}. The password is unchanged.`
                  : `${change.person.name || 'This person'}'s phone number is now ${change.newPhone}.`,
            )
            setPage(1)
            load()
          }}
        />
      ) : null}
    </div>
  )
}

export default ChangeEmailPage
