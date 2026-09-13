import { type FormEvent, useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/theme.css'
import '../styles/mfa.css'

interface LocationState {
  sessionId: string
}

export const MFAPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { verifyMfa, error, clearError, isAuthenticated } = useAuth()

  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [codeInputs, setCodeInputs] = useState(['', '', '', '', ''])
  const [timeLeft, setTimeLeft] = useState(300) // 5 minutes

  const sessionId = (location.state as LocationState)?.sessionId

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard')
    }
  }, [isAuthenticated, navigate])

  // Timer for MFA code expiration
  useEffect(() => {
    if (timeLeft <= 0) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearError()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft, clearError])

  useEffect(() => {
    if (!sessionId) {
      navigate('/login')
    }
  }, [sessionId, navigate])

  const handleCodeInput = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const value = e.target.value.replace(/[^0-9]/g, '')
    const newInputs = [...codeInputs]
    newInputs[index] = value.slice(-1)
    setCodeInputs(newInputs)

    // Auto-focus next input
    if (value && index < 4) {
      const nextInput = document.querySelector(`input[data-index="${index + 1}"]`) as HTMLInputElement
      nextInput?.focus()
    }

    // Update full code
    const fullCode = newInputs.join('')
    setCode(fullCode)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !codeInputs[index] && index > 0) {
      const prevInput = document.querySelector(`input[data-index="${index - 1}"]`) as HTMLInputElement
      prevInput?.focus()
    }
  }

  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (!sessionId || code.length !== 5 || isLoading) return

    clearError()
    setIsLoading(true)

    try {
      await verifyMfa(code, sessionId)
      navigate('/dashboard')
    } catch (err) {
      console.error('MFA verification error:', err)
      // Clear the code inputs on error
      setCodeInputs(['', '', '', '', ''])
      setCode('')
      const firstInput = document.querySelector('input[data-index="0"]') as HTMLInputElement
      firstInput?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  // Auto-submit when all 5 digits are entered
  useEffect(() => {
    if (code.length === 5 && !isLoading && timeLeft > 0 && sessionId) {
      const submitCode = async () => {
        clearError()
        setIsLoading(true)
        try {
          await verifyMfa(code, sessionId)
          navigate('/dashboard')
        } catch (err) {
          console.error('MFA verification error:', err)
          setCodeInputs(['', '', '', '', ''])
          setCode('')
          const firstInput = document.querySelector('input[data-index="0"]') as HTMLInputElement
          firstInput?.focus()
          setIsLoading(false)
        }
      }

      submitCode()
    }
  }, [code, isLoading, timeLeft, sessionId, verifyMfa, navigate, clearError])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (!sessionId) {
    return null
  }

  return (
    <div className="mfa-container">
      <div className="mfa-wrapper">
        {/* Header */}
        <div className="mfa-header">
          <div className="logo-section">
            <div className="logo-icon">🛡️</div>
            <h1>KROG VAMS</h1>
          </div>
          <p className="subtitle">
            Visitor & Access Management System with Centralized Multi-Factor Authentication (MFA)
          </p>
        </div>

        {/* Form Section */}
        <div className="mfa-form-section">
          <h2>Enter Verification Code</h2>

          <form onSubmit={(e) => handleSubmit(e)} className="mfa-form">

            {/* Code Input */}
            <div className="code-input-group">
              {codeInputs.map((value, index) => (
                <input
                  key={index}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={value}
                  onChange={(e) => handleCodeInput(e, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  data-index={index}
                  className="code-input"
                  disabled={isLoading || timeLeft === 0}
                  autoFocus={index === 0}
                />
              ))}
            </div>

            {/* Timer */}
            <div className={`timer ${timeLeft < 60 ? 'warning' : ''}`}>
              <span className="timer-icon">⏱️</span>
              <span>Code expires in {formatTime(timeLeft)}</span>
            </div>

            {/* Error Message */}
            {error && <div className="error-message">{error}</div>}

            {/* Expired Message */}
            {timeLeft === 0 && (
              <div className="expired-message">
                Verification code expired. Please request a new one.
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={isLoading || code.length !== 5 || timeLeft === 0}
            >
              <span>
                {isLoading ? 'Verifying...' : 'Verify MFA Code'}
              </span>
              <span className="btn-arrow">→</span>
            </button>

            {/* Back Button */}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate('/login')}
              disabled={isLoading}
            >
              Back to Login
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
