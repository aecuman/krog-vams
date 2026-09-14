import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import '../styles/navbar.css'

export const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showProfileMenu, setShowProfileMenu] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Left: KROG Security Logo */}
        <div className="navbar-left">
          <button className="navbar-logo" onClick={() => navigate('/dashboard')}>
            <Logo variant="icon" size="sm" />
            <div className="navbar-logo-text-group">
              <span className="navbar-logo-text">KROG SECURITY</span>
              <span className="navbar-logo-tagline">Visitor Management System</span>
            </div>
          </button>
        </div>

        {/* Right: Profile & Logout */}
        <div className="navbar-right">
          <div className="navbar-profile-container">
            <button
              className="navbar-profile"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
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
            </button>

            {/* Profile Dropdown Menu */}
            {showProfileMenu && (
              <div className="profile-menu">
                <div className="profile-menu-header">
                  <div className="profile-name">{user?.name || 'User'}</div>
                  <div className="profile-email">{user?.email || 'user@krog.security'}</div>
                </div>
                <div className="profile-menu-divider"></div>
                <button
                  className="profile-menu-item logout-item"
                  onClick={() => {
                    handleLogout()
                    setShowProfileMenu(false)
                  }}
                >
                  <span className="logout-icon">🚪</span> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
