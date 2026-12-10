
import { useState } from 'react'
import { activateAccount } from './services/api'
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
    <div className="activation-page">
      <div className="activation-card">
        <h1>Fitness Freak</h1>

        {success ? (
          <>
            <h2>Account Activated!</h2>
            <p>Your account is ready. You can now log in.</p>
            <a className="activation-button" href="/">
              Go to Login
            </a>
          </>
        ) : (
          <>
            <h2>Activate Your Account</h2>
            <p>Create a password to access your account.</p>

            {!token && (
              <div className="activation-error">
                Invalid or missing activation link.
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="password">New Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                minLength={12}
                maxLength={72}
                required
              />

              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
                required
              />

              <p className="activation-hint">
                Password must contain at least 12 characters.
              </p>

              {error && (
                <div className="activation-error">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="activation-button"
                disabled={loading || !token}
              >
                {loading ? 'Activating...' : 'Activate Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

export default ActivationPage

