import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
    LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import {
  login,
  requestPasswordReset,
  resendSignupCode,
  resetPassword,
  startSignup,
  verifySignup,
} from '../services/auth'
import './AuthPage.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  code: '',
}

function validatePassword(password) {
  return password.length >= 8
    && password.length <= 128
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password)
}

function AuthPage({ initialMode, resetToken, theme, onToggleTheme, startupError, onRetry, onAuthenticated }) {
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState(EMPTY_FORM)
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function changeMode(nextMode) {
    setError('')
    setNotice('')
    setMode(nextMode)
  }

  async function submitLogin(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const email = form.email.trim()
    if (!EMAIL_PATTERN.test(email) || !form.password) {
      setError('Enter a valid email address and password.')
      return
    }

    setBusy(true)
    try {
      const result = await login({ email, password: form.password, rememberMe })
      onAuthenticated(result.user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitSignup(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const name = form.name.trim()
    const email = form.email.trim()
    if (name.length < 2 || name.length > 80) {
      setError('Enter your full name (2 to 80 characters).')
      return
    }
    if (!EMAIL_PATTERN.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (!validatePassword(form.password)) {
      setError('Use at least 8 characters with an uppercase letter, a lowercase letter, and a number.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const result = await startSignup({ name, email, password: form.password })
      setMode('verify')
      setNotice(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitVerification(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const code = form.code.trim()
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the six-digit code from your email.')
      return
    }

    setBusy(true)
    try {
      const result = await verifySignup(form.email.trim(), code)
      onAuthenticated(result.user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleResendCode() {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const result = await resendSignupCode(form.email.trim())
      setNotice(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitForgotPassword(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      setError('Enter a valid email address.')
      return
    }

    setBusy(true)
    try {
      const result = await requestPasswordReset(form.email.trim())
      setNotice(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitResetPassword(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!resetToken) {
      setError('This password reset link is invalid or expired. Request a new one.')
      return
    }
    if (!validatePassword(form.password)) {
      setError('Use at least 8 characters with an uppercase letter, a lowercase letter, and a number.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const result = await resetPassword(resetToken, form.password)
      setForm(EMPTY_FORM)
      setMode('login')
      setNotice(result.message)
      window.history.replaceState({}, '', window.location.pathname)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const isPasswordMode = ['login', 'signup', 'reset'].includes(mode)
  const title = {
    login: 'Welcome back',
    signup: 'Create your account',
    verify: 'Check your email',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
  }[mode]
  const subtitle = {
    login: 'Pick up where your learning left off.',
    signup: 'One account for your study workspace.',
    verify: `Enter the verification code sent to ${form.email}.`,
    forgot: 'We will email you a secure password reset link.',
    reset: 'Use a new password you have not used before.',
  }[mode]

  return (
    <main className="auth-screen">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="theme-toggle--floating" />
      <div className="auth-layout">
        <aside className="auth-story">
          <div className="auth-brand">
           <span className="auth-brand-mark">
  <img src="/devnest-logo.png" alt="DevNest" />
</span>
            <span>DevNest</span>
          </div>
          <div className="auth-story-content">
            <span className="auth-story-kicker">YOUR GROWTH WORKSPACE</span>
            <h1>Make progress<br />feel <em>visible.</em></h1>
            <p>Keep your study plans, DSA practice, and everyday habits in one calm place.</p>
            <div className="auth-story-points">
              <span><CheckCircle2 size={15} /> A clear view of your learning</span>
              <span><ShieldCheck size={15} /> Private account-based progress</span>
            </div>
          </div>
          <div className="auth-story-footer">Study with intention. Grow at your pace.</div>
        </aside>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-mobile-brand">
            <span className="auth-brand-mark">
  <img src="/devnest-logo.png" alt="DevNest" />
</span>
            <span>DevNest</span>
          </div>
          <div className="auth-form-heading">
            <span className="auth-eyebrow">
              {mode === 'verify' ? 'EMAIL VERIFICATION' : 'STUDENT WORKSPACE'}
            </span>
            <h2 id="auth-title">{title}</h2>
            <p>{subtitle}</p>
          </div>

          {startupError && (
            <div className="auth-message auth-message--error" role="alert">
              <span>{startupError}</span>
              <button type="button" onClick={onRetry} disabled={busy}>Retry connection</button>
            </div>
          )}
          {error && <div className="auth-message auth-message--error" role="alert">{error}</div>}
          {notice && (
            <div className="auth-message auth-message--success" role="status">
              <CheckCircle2 size={16} />
              <span>{notice}</span>
            </div>
          )}

          {mode === 'login' && (
            <form className="auth-form" onSubmit={submitLogin}>
              <label className="auth-field">
                <span>Email address</span>
                <span className="auth-input-wrap">
                  <Mail size={16} aria-hidden="true" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(event) => updateField('email', event.target.value)}
                    placeholder="you@example.com"
                  />
                </span>
              </label>
              <label className="auth-field">
                <span>Password</span>
                <span className="auth-input-wrap">
                  <LockKeyhole size={16} aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="auth-visibility"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
              </label>
              <div className="auth-form-options">
                <label className="auth-checkbox">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  <span>Remember me</span>
                </label>
                <button type="button" className="auth-text-button" onClick={() => changeMode('forgot')}>
                  Forgot password?
                </button>
              </div>
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Signing in...' : 'Log in'}
                {!busy && <ArrowRight size={16} />}
              </button>
              <p className="auth-switch">
                New to the workspace?{' '}
                <button type="button" onClick={() => changeMode('signup')}>Create an account</button>
              </p>
            </form>
          )}

          {mode === 'signup' && (
            <form className="auth-form" onSubmit={submitSignup}>
              <label className="auth-field">
                <span>Full name</span>
                <input
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder="Your name"
                />
              </label>
              <label className="auth-field">
                <span>Email address</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  placeholder="you@example.com"
                />
              </label>
              <label className="auth-field">
                <span>Password</span>
                <span className="auth-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    className="auth-visibility"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
                <small>Include uppercase, lowercase, and a number.</small>
              </label>
              <label className="auth-field">
                <span>Confirm password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.confirmPassword}
                  onChange={(event) => updateField('confirmPassword', event.target.value)}
                  placeholder="Enter your password again"
                />
              </label>
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Sending code...' : 'Continue with email verification'}
                {!busy && <ArrowRight size={16} />}
              </button>
              <p className="auth-switch">
                Already have an account?{' '}
                <button type="button" onClick={() => changeMode('login')}>Log in</button>
              </p>
            </form>
          )}

          {mode === 'verify' && (
            <form className="auth-form" onSubmit={submitVerification}>
              <label className="auth-field">
                <span>Six-digit verification code</span>
                <input
                  className="auth-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={form.code}
                  onChange={(event) => updateField('code', event.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                />
              </label>
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Verifying...' : 'Verify email'}
                {!busy && <ArrowRight size={16} />}
              </button>
              <p className="auth-switch">
                Didn't receive a code?{' '}
                <button type="button" onClick={handleResendCode} disabled={busy}>Resend code</button>
              </p>
              <button type="button" className="auth-back-button" onClick={() => changeMode('signup')}>
                <ArrowLeft size={14} /> Back to signup
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form className="auth-form" onSubmit={submitForgotPassword}>
              <label className="auth-field">
                <span>Email address</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  placeholder="you@example.com"
                />
              </label>
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Sending link...' : 'Send reset link'}
                {!busy && <ArrowRight size={16} />}
              </button>
              <button type="button" className="auth-back-button" onClick={() => changeMode('login')}>
                <ArrowLeft size={14} /> Back to log in
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form className="auth-form" onSubmit={submitResetPassword}>
              <label className="auth-field">
                <span>New password</span>
                <span className="auth-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    className="auth-visibility"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
                <small>Include uppercase, lowercase, and a number.</small>
              </label>
              <label className="auth-field">
                <span>Confirm new password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.confirmPassword}
                  onChange={(event) => updateField('confirmPassword', event.target.value)}
                  placeholder="Enter your new password again"
                />
              </label>
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Updating password...' : 'Reset password'}
                {!busy && <ArrowRight size={16} />}
              </button>
              <button type="button" className="auth-back-button" onClick={() => changeMode('login')}>
                <ArrowLeft size={14} /> Back to log in
              </button>
            </form>
          )}

          {isPasswordMode && (
            <p className="auth-security-note">
              <ShieldCheck size={14} />
              Your password is protected with secure, one-way hashing.
            </p>
          )}
        </section>
      </div>
    </main>
  )
}

export default AuthPage
