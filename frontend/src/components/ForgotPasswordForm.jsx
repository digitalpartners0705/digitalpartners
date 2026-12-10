import { useEffect, useState } from 'react'
import {
  requestPasswordReset,
  resetPasswordWithOtp,
  verifyPasswordResetOtp,
} from '../services/api'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_PATTERN = /^\d{6}$/
const RESEND_SECONDS = 60

const fieldClass =
  'w-full rounded-lg border border-[#d5dbe6] bg-white px-3.5 py-2.5 text-base text-[#12203a] outline-none transition placeholder:text-slate-400 focus:border-[#e0a31a] focus:ring-2 focus:ring-[#f6d98a] sm:text-sm'

const primaryButtonClass =
  'w-full rounded-xl bg-[#e8a317] py-3 text-sm font-bold text-[#1a1404] shadow-sm transition hover:bg-[#d79610] disabled:cursor-not-allowed disabled:opacity-70'

function ForgotPasswordForm({ initialEmail = '', onBackToLogin }) {
  const [step, setStep] = useState(1) // 1: email, 2: otp, 3: new password, 4: done
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [infoMessage, setInfoMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  useEffect(() => {
    if (resendCooldown <= 0) return undefined
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldown])

  const handleSendOtp = async (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail) {
      setErrors({ email: 'Email is required' })
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrors({ email: 'Enter a valid email address' })
      return
    }

    setSubmitting(true)
    setErrors({})
    setInfoMessage('')
    try {
      const data = await requestPasswordReset(trimmedEmail)
      setEmail(trimmedEmail)
      setOtp('')
      setInfoMessage(data.message || 'If an account exists with this email, a 6-digit verification code has been sent.')
      setResendCooldown(RESEND_SECONDS)
      setStep(2)
    } catch (error) {
      setErrors({ form: error.response?.data?.message || 'Could not send verification code. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return
    setResending(true)
    setErrors({})
    try {
      const data = await requestPasswordReset(email.trim().toLowerCase())
      setOtp('')
      setInfoMessage(data.message || 'A new 6-digit verification code has been sent.')
      setResendCooldown(RESEND_SECONDS)
    } catch (error) {
      setErrors({ form: error.response?.data?.message || 'Could not resend code. Please wait and try again.' })
    } finally {
      setResending(false)
    }
  }

  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    const cleanOtp = otp.trim()
    if (!OTP_PATTERN.test(cleanOtp)) {
      setErrors({ otp: 'Enter the 6-digit verification code' })
      return
    }

    setSubmitting(true)
    setErrors({})
    try {
      await verifyPasswordResetOtp({ email: email.trim().toLowerCase(), otp: cleanOtp })
      setInfoMessage('')
      setStep(3)
    } catch (error) {
      setErrors({ form: error.response?.data?.message || 'Invalid or expired verification code.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetPassword = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!newPassword) nextErrors.newPassword = 'New password is required'
    else if (newPassword.length < 6) nextErrors.newPassword = 'Password must be at least 6 characters'
    if (!confirmPassword) nextErrors.confirmPassword = 'Confirm your new password'
    else if (newPassword !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setErrors({})
    try {
      const data = await resetPasswordWithOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      })
      setInfoMessage(data.message || 'Your password has been reset successfully.')
      setStep(4)
    } catch (error) {
      const message = error.response?.data?.message || 'Could not reset password. Please try again.'
      setErrors({ form: message })
      if (/expired|invalid|attempts/i.test(message)) {
        setStep(2)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (step === 4) {
    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="pr-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Password updated</p>
          <h2 id="auth-modal-title" className="mt-1 text-xl font-bold tracking-tight text-[#10203c] sm:text-2xl">
            You&apos;re all set
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            {infoMessage || 'Your password has been reset successfully. You can now log in with your new password.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onBackToLogin(email)}
          className={primaryButtonClass}
        >
          Back to Login
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="pr-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">
          {step === 1 ? 'Account recovery' : step === 2 ? 'Step 2 of 3 · Verify email' : 'Step 3 of 3 · New password'}
        </p>
        <h2 id="auth-modal-title" className="mt-1 text-xl font-bold tracking-tight text-[#10203c] sm:text-2xl">
          {step === 1
            ? 'Forgot your password?'
            : step === 2
              ? 'Enter verification code'
              : 'Create a new password'}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">
          {step === 1 ? (
            'Enter your registered email address and we will send you a 6-digit verification code.'
          ) : step === 2 ? (
            <>
              Enter the 6-digit code sent to{' '}
              <span className="break-all font-medium text-slate-700">{email}</span>. It expires in 10 minutes.
            </>
          ) : (
            'Choose a strong new password for your Digital Vidhya account.'
          )}
        </p>
      </div>

      {infoMessage && step === 2 ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{infoMessage}</p>
      ) : null}

      {errors.form ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>
      ) : null}

      {step === 1 ? (
        <form onSubmit={handleSendOtp} noValidate className="space-y-4">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setErrors({})
              }}
              className={fieldClass}
            />
            {errors.email ? <p className="mt-1.5 text-xs text-red-600">{errors.email}</p> : null}
          </div>

          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting ? 'Sending code...' : 'Send 6-Digit Code'}
          </button>
        </form>
      ) : null}

      {step === 2 ? (
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">6-Digit Code</span>
              <button
                type="button"
                onClick={() => {
                  setStep(1)
                  setErrors({})
                  setInfoMessage('')
                }}
                className="text-xs font-semibold text-[#c48a09] hover:text-[#a87408]"
              >
                Change email
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, '').slice(0, 6)
                setOtp(digits)
                setErrors({})
              }}
              className={`${fieldClass} pl-[0.35em] text-center font-mono text-base font-bold tracking-[0.35em] sm:pl-[0.4em] sm:text-lg sm:tracking-[0.4em]`}
            />
            {errors.otp ? <p className="mt-1.5 text-xs text-red-600">{errors.otp}</p> : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-slate-500">
            <span>Didn&apos;t receive the email? Check spam or resend.</span>
            <button
              type="button"
              disabled={resendCooldown > 0 || resending}
              onClick={handleResendOtp}
              className="shrink-0 font-semibold text-[#c48a09] hover:text-[#a87408] disabled:cursor-not-allowed disabled:text-slate-400"
            >
              {resending
                ? 'Sending...'
                : resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : 'Resend code'}
            </button>
          </div>

          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting ? 'Verifying...' : 'Verify Code'}
          </button>
        </form>
      ) : null}

      {step === 3 ? (
        <form onSubmit={handleResetPassword} noValidate className="space-y-4">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">New Password</span>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                name="newPassword"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value)
                  setErrors((prev) => ({ ...prev, newPassword: '', form: '' }))
                }}
                className={`${fieldClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1.5 py-1 text-xs font-semibold text-slate-500 hover:text-[#12203a]"
              >
                {showNewPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.newPassword ? <p className="mt-1.5 text-xs text-red-600">{errors.newPassword}</p> : null}
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Confirm New Password</span>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  setErrors((prev) => ({ ...prev, confirmPassword: '', form: '' }))
                }}
                className={`${fieldClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1.5 py-1 text-xs font-semibold text-slate-500 hover:text-[#12203a]"
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.confirmPassword ? (
              <p className="mt-1.5 text-xs text-red-600">{errors.confirmPassword}</p>
            ) : null}
          </div>

          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting ? 'Resetting password...' : 'Reset Password'}
          </button>
        </form>
      ) : null}

      <p className="text-center text-sm text-slate-500">
        Remember your password?{' '}
        <button
          type="button"
          onClick={() => onBackToLogin(email)}
          className="font-semibold text-[#10203c] hover:text-[#c48a09]"
        >
          Back to Login
        </button>
      </p>
    </div>
  )
}

export default ForgotPasswordForm
