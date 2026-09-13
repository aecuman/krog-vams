import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

export const Dashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  useEffect(() => {
    // Auto-redirect to role-specific dashboard
    if (user?.role === 'SystemAdmin') {
      navigate('/system-admin', { replace: true })
    } else if (user?.role === 'SchoolAdmin') {
      navigate('/school-admin', { replace: true })
    } else if (user?.role === 'Guard') {
      navigate('/guard', { replace: true })
    } else if (user?.role === 'Teacher') {
      navigate('/teacher', { replace: true })
    }
  }, [user, navigate])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <div className="brand-icon">🛡️</div>
          <h1>KROG VAMS</h1>
        </div>
        <div className="nav-user">
          <span className="user-name">{user?.name}</span>
          <span className="user-role">{user?.role}</span>
          <button className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      <main className="dashboard-content">
        <div className="welcome-card">
          <h2>Welcome, {user?.name}!</h2>
          <div className="user-info">
            <div className="info-item">
              <span className="label">Email:</span>
              <span className="value">{user?.email}</span>
            </div>
            <div className="info-item">
              <span className="label">Role:</span>
              <span className="value">{user?.role}</span>
            </div>
            {user?.phone && (
              <div className="info-item">
                <span className="label">Phone:</span>
                <span className="value">{user.phone}</span>
              </div>
            )}
            <div className="info-item">
              <span className="label">MFA Status:</span>
              <span className="value">
                {user?.twoFactorEnabled ? '✓ Enabled' : '✗ Disabled'}
              </span>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="card-icon">👥</div>
            <h3>User Management</h3>
            <p>Manage system users and permissions</p>
            <button className="card-btn">Coming Soon</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">📋</div>
            <h3>Visit Management</h3>
            <p>Track visitor check-ins and check-outs</p>
            <button className="card-btn">Coming Soon</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">📊</div>
            <h3>Activity Logs</h3>
            <p>Review system activity and audit logs</p>
            <button className="card-btn">Coming Soon</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">⚙️</div>
            <h3>Settings</h3>
            <p>Configure system preferences</p>
            <button className="card-btn">Coming Soon</button>
          </div>
        </div>
      </main>
    </div>
  )
}
