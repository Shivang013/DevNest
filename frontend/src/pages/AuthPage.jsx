import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import { login, loginWithGoogle, signup } from '../services/auth'
import './AuthPage.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMPTY_FORM = { name: '', email: '', password: '', confirmPassword: '' }

function validatePassword(password) {
  return password.length >= 8 && password.length <= 128
    && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)
}

export default function AuthPage({ initialMode, theme, onToggleTheme, startupError, onRetry, onAuthenticated }) {
  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login')
  const [form, setForm] = useState(EMPTY_FORM)
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function updateField(field, value) { setForm((current) => ({ ...current, [field]: value })) }
  function changeMode(next) { setError(''); setMode(next) }

  async function submit(event) {
    event.preventDefault(); setError('')
    const email = form.email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(email)) return setError('Enter a valid email address.')
    if (mode === 'signup') {
      if (form.name.trim().length < 2 || form.name.trim().length > 80) return setError('Enter your full name (2 to 80 characters).')
      if (!validatePassword(form.password)) return setError('Use at least 8 characters with an uppercase letter, a lowercase letter, and a number.')
      if (form.password !== form.confirmPassword) return setError('The passwords do not match.')
    } else if (!form.password) return setError('Enter your password.')

    setBusy(true)
    try {
      const result = mode === 'signup'
        ? await signup({ name: form.name.trim(), email, password: form.password })
        : await login({ email, password: form.password, rememberMe })
      onAuthenticated(result.user)
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }

  async function handleGoogleSuccess(credentialResponse) {
    setError(''); setBusy(true)
    try {
      const result = await loginWithGoogle(credentialResponse.credential)
      onAuthenticated(result.user)
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }

  const isSignup = mode === 'signup'

  return (
    <main className="auth-screen">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="theme-toggle--floating" />
      <div className="auth-layout">
        <aside className="auth-story">
          <div className="auth-brand"><span className="auth-brand-mark"><img src="/devnest-logo.png" alt="DevNest" /></span><span>DevNest</span></div>
          <div className="auth-story-content">
            <span className="auth-story-kicker">YOUR GROWTH WORKSPACE</span>
            <h1>Make progress<br />feel <em>visible.</em></h1>
            <p>Keep your study plans, DSA practice, and everyday habits in one calm place.</p>
            <div className="auth-story-points"><span><CheckCircle2 size={15} /> A clear view of your learning</span><span><ShieldCheck size={15} /> Private account-based progress</span></div>
          </div>
          <div className="auth-story-footer">Study with intention. Grow at your pace.</div>
        </aside>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-mobile-brand"><span className="auth-brand-mark"><img src="/devnest-logo.png" alt="DevNest" /></span><span>DevNest</span></div>
          <div className="auth-form-heading">
            <span className="auth-eyebrow">STUDENT WORKSPACE</span>
            <h2 id="auth-title">{isSignup ? 'Create your account' : 'Welcome back'}</h2>
            <p>{isSignup ? 'One account for your study workspace.' : 'Pick up where your learning left off.'}</p>
          </div>

          {startupError && <div className="auth-message auth-message--error" role="alert"><span>{startupError}</span><button type="button" onClick={onRetry} disabled={busy}>Retry connection</button></div>}
          {error && <div className="auth-message auth-message--error" role="alert">{error}</div>}

          <div className="auth-google-option">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google sign-in was cancelled or could not be completed.')}
              text={isSignup ? 'signup_with' : 'signin_with'}
              shape="rectangular"
              theme="outline"
              size="large"
              width="100%"
              useOneTap={false}
            />
          </div>
          <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>

          <form className="auth-form" onSubmit={submit}>
            {isSignup && <label className="auth-field"><span>Full name</span><span className="auth-input-wrap"><UserRound size={16} /><input type="text" autoComplete="name" maxLength={80} required value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Your name" /></span></label>}
            <label className="auth-field"><span>Email address</span><span className="auth-input-wrap"><Mail size={16} /><input type="email" autoComplete="email" required value={form.email} onChange={(e) => updateField('email', e.target.value)} placeholder="you@example.com" /></span></label>
            <label className="auth-field"><span>Password</span><span className="auth-input-wrap"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={isSignup ? 8 : undefined} required value={form.password} onChange={(e) => updateField('password', e.target.value)} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} /><button type="button" className="auth-visibility" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>{isSignup && <small>Include uppercase, lowercase, and a number.</small>}</label>
            {isSignup && <label className="auth-field"><span>Confirm password</span><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={form.confirmPassword} onChange={(e) => updateField('confirmPassword', e.target.value)} placeholder="Enter your password again" /></label>}
            {!isSignup && <label className="auth-checkbox"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /><span>Remember me</span></label>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? (isSignup ? 'Creating account...' : 'Signing in...') : (isSignup ? 'Create account' : 'Log in')}{!busy && <ArrowRight size={16} />}</button>
            <p className="auth-switch">{isSignup ? 'Already have an account?' : 'New to the workspace?'} <button type="button" onClick={() => changeMode(isSignup ? 'login' : 'signup')}>{isSignup ? 'Log in' : 'Create an account'}</button></p>
          </form>
          <p className="auth-security-note"><ShieldCheck size={14} /> Your password is protected with secure, one-way hashing.</p>
        </section>
      </div>
    </main>
  )
}
