import { useEffect, useState } from 'react'
import ForgotPasswordForm from './ForgotPasswordForm'
import LoginForm from './LoginForm'
import SignupForm from './SignupForm'

function AuthModal({ isOpen, mode, onModeChange, onClose, onSuccess, signupDefaults }) {
  const [sharedEmail, setSharedEmail] = useState('')
  useEffect(() => {
    if (!isOpen) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        aria-label="Close modal"
        className="absolute inset-0 bg-[#020617]/75"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className={`relative z-10 max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto rounded-2xl border border-[#f3e2b3] bg-[#fffdf8] p-5 text-slate-900 antialiased shadow-[0_18px_50px_rgba(0,0,0,0.35)] sm:max-h-[90vh] sm:p-8 ${
          mode === 'signup' ? 'max-w-lg' : 'max-w-md'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#f6edd6] hover:text-slate-900 sm:right-4 sm:top-4 sm:h-8 sm:w-8"
          aria-label="Close"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {mode === 'signup' ? (
          <SignupForm
            defaults={signupDefaults}
            onSwitchToLogin={() => onModeChange('login')}
            onSuccess={onSuccess}
          />
        ) : mode === 'forgot' ? (
          <ForgotPasswordForm
            initialEmail={sharedEmail}
            onBackToLogin={(email) => {
              if (email) setSharedEmail(email)
              onModeChange('login')
            }}
          />
        ) : (
          <LoginForm
            initialEmail={sharedEmail}
            onSwitchToSignup={() => onModeChange('signup')}
            onSwitchToForgot={(email) => {
              setSharedEmail(email || '')
              onModeChange('forgot')
            }}
            onSuccess={onSuccess}
          />
        )}
      </div>
    </div>
  )
}

export default AuthModal
