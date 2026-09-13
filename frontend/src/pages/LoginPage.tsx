import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/theme.css'
import '../styles/login.css'

export const LoginPage = () => {
  const navigate = useNavigate()
  const { login, error, clearError } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    clearError()
    setIsLoading(true)

    try {
      const result = await login(email, password)
      if (result.requiresMfa) {
        // Store email for MFA page
        sessionStorage.setItem('loginEmail', email)
        setSessionId(result.sessionId)
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      console.error('Login error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  if (sessionId) {
    navigate('/mfa', { state: { sessionId } })
  }

  return (
    <div className="login-container">
      <div className="login-wrapper">
        {/* Header */}
        <div className="login-header">
          <div className="logo-section">
            <div className="logo-icon">🛡️</div>
            <h1>KROG VAMS</h1>
          </div>
          <p className="subtitle">
            Visitor & Access Management System
          </p>
        </div>

        {/* Form Section */}
        <div className="login-form-section">
          <h2>Sign In</h2>

          <form onSubmit={handleSubmit} className="login-form">
            {/* Email Field */}
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon">✉️</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., superadmin@krogvams.com"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <span className="input-icon">🔐</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && <div className="error-message">{error}</div>}

            {/* Demo Credentials */}
            <div className="demo-credentials">
              <p><strong>Demo Accounts:</strong></p>
              <ul>
                <li>System Admin: superadmin@krogvams.com (MFA: 123456)</li>
                <li>School Admin: admin@demo.school (MFA: any code)</li>
                <li>Guard: guard1@demo.school (MFA: 12345)</li>
                <li>Teacher: teacher@demo.school (no MFA)</li>
              </ul>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={isLoading}
            >
              <span>
                {isLoading ? 'Signing in...' : 'Login'}
              </span>
              <span className="btn-arrow">→</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
