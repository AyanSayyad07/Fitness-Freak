import { useState } from 'react'
import { activateAccount } from './services/api'
import { ArrowRightIcon, CheckCircleIcon } from './components/Icons'
import { AlertBanner } from './components/UI'
import './App.css'

function ActivationPage() {
  const token = new URLSearchParams(window.location.search).get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('Invalid or missing activation link.')
      return
    }

    if (password.length < 12) {
      setError('Password must contain at least 12 characters.')
      return
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must not exceed 72 UTF-8 bytes.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)
      await activateAccount(token, password)
      window.history.replaceState({}, document.title, '/activate')
      setSuccess(true)
    } catch (err) {
      setError(err.message || 'Account activation failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ff-auth-page">
      <div className="ff-auth-card">
        <div className="ff-auth-brand">
          <div className="ff-brand-mark">FF</div>
          <div className="ff-brand-copy">
            <h2>FITNESS FREAK</h2>
            <span>Account Activation</span>
          </div>
        </div>

        {success ? (
          <div className="ff-empty-state" style={{ padding: '16px 0 6px' }}>
            <div className="ff-empty-icon" style={{ background: 'var(--ff-success-bg)', color: 'var(--ff-success)' }}>
              <CheckCircleIcon size={24} />
            </div>
            <strong>Account Activated!</strong>
            <p>Your account is ready. You can now log in to your Fitness Freak workspace.</p>
            <div className="ff-empty-action" style={{ width: '100%' }}>
              <a
                className="ff-btn ff-btn-primary"
                href="/"
                style={{ width: '100%', minHeight: '44px' }}
              >
                Go to Login
                <ArrowRightIcon size={16} />
              </a>
            </div>
          </div>
        ) : (
          <>
            <h1>Activate your account</h1>
            <p className="ff-auth-subtitle">
              Create a strong password to finish setting up your Fitness Freak account.
            </p>

            {!token && (
              <div style={{ marginBottom: '14px' }}>
                <AlertBanner type="error" message="Invalid or missing activation link." />
              </div>
            )}

            <form className="ff-auth-form" onSubmit={handleSubmit}>
              <div className="ff-field">
                <label htmlFor="password">New Password</label>
                <input
                  id="password"
                  className="ff-input"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter new password"
                  minLength={12}
                  maxLength={72}
                  required
                />
              </div>

              <div className="ff-field">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  id="confirmPassword"
                  className="ff-input"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Confirm new password"
                  required
                />
                <span className="ff-field-hint">
                  Password must contain at least 12 characters.
                </span>
              </div>

              {error && <AlertBanner type="error" message={error} />}

              <button
                type="submit"
                className="ff-btn ff-btn-primary"
                disabled={loading || !token}
                style={{ width: '100%', minHeight: '44px', marginTop: '4px' }}
              >
                {loading ? 'Activating...' : 'Activate Account'}
                {!loading && <ArrowRightIcon size={16} />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

export default ActivationPage
