import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import '../styles/navbar.css'

export const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Left: Logo */}
        <div className="navbar-left">
          <button className="navbar-logo" onClick={() => navigate('/dashboard')}>
            <span className="navbar-logo-icon">🔐</span>
            <span className="navbar-logo-text">KROG VAMS</span>
          </button>
        </div>

        {/* Right: Profile */}
        <div className="navbar-right">
          <div className="navbar-profile">
            <div className="profile-info">
              <div className="profile-name">{user?.name || 'User'}</div>
              <div className="profile-role">{user?.role || 'User'}</div>
            </div>
            <div className="profile-avatar">
              {user?.name
                ? user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)
                : 'U'}
            </div>
          </div>
          <button className="navbar-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}
