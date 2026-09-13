import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

interface PreRegistration {
  id: string
  visitorId: string
  purpose: string
  hostTeacherName: string
  qrToken: string
  createdAt: string
}

export const TeacherDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [registrations, setRegistrations] = useState<PreRegistration[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showPreRegister, setShowPreRegister] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    vehiclePlate: '',
    purpose: '',
  })

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    if (user?.schoolId) {
      fetchRegistrations()
    }
  }, [user?.schoolId])

  const fetchRegistrations = async () => {
    if (!user?.schoolId) return
    try {
      setIsLoading(true)
      const response = await fetch(`${API_BASE}/schools/${user.schoolId}/visitors`)
      if (response.ok) {
        const data = await response.json()
        setRegistrations(data)
      }
    } catch (err) {
      setError('Failed to load registrations')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePreRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.schoolId) return

    try {
      const response = await fetch(`${API_BASE}/visitors/pre-register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: user.schoolId,
          fullName: formData.fullName,
          phone: formData.phone,
          vehicleLicensePlate: formData.vehiclePlate,
          purposeOfVisit: formData.purpose,
          hostTeacherName: user.name,
        }),
      })

      if (response.ok) {
        const preReg = await response.json()
        setFormData({ fullName: '', phone: '', vehiclePlate: '', purpose: '' })
        setShowPreRegister(false)
        fetchRegistrations()
        
        // Show QR token for display/printing
        alert(`Pre-registration successful!\n\nQR Token: ${preReg.qrToken}\n\nShare this with the visitor for gate entry.`)
      } else {
        setError('Failed to pre-register visitor')
      }
    } catch (err) {
      setError('Failed to pre-register visitor')
      console.error(err)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  if (user?.role !== 'Teacher') {
    return <div>Unauthorized</div>
  }

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <div className="brand-icon">👨‍🏫</div>
          <h1>Teacher Dashboard - Visitor Pre-registration</h1>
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
          <p>Pre-register expected visitors and contractors for faster gate entry.</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="card-icon">👥</div>
            <h3>Pre-registered Visitors</h3>
            <p>{registrations.length} total</p>
            <button className="card-btn">View All</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">📝</div>
            <h3>My Class</h3>
            <p>Class information and students</p>
            <button className="card-btn">View Details</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">📊</div>
            <h3>Activity Log</h3>
            <p>View visitor check-ins</p>
            <button className="card-btn">View Logs</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">⚙️</div>
            <h3>Settings</h3>
            <p>Manage your preferences</p>
            <button className="card-btn">Configure</button>
          </div>
        </div>

        <div className="section">
          <div className="section-header">
            <h3>Visitor Pre-registration</h3>
            <button className="btn-primary" onClick={() => setShowPreRegister(!showPreRegister)}>
              {showPreRegister ? 'Cancel' : '+ Pre-register Visitor'}
            </button>
          </div>

          {showPreRegister && (
            <form className="card form" onSubmit={handlePreRegister}>
              <div className="info-box">
                <p>Pre-register expected visitors or contractors to streamline gate check-in.</p>
              </div>

              <div className="form-group">
                <label>Visitor Full Name *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g., John Smith"
                  required
                />
              </div>

              <div className="form-group">
                <label>Contact Phone Number *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g., +1-555-0100"
                  required
                />
              </div>

              <div className="form-group">
                <label>Vehicle License Plate *</label>
                <input
                  type="text"
                  value={formData.vehiclePlate}
                  onChange={(e) => setFormData({ ...formData, vehiclePlate: e.target.value })}
                  placeholder="e.g., ABC-1234"
                  required
                />
              </div>

              <div className="form-group">
                <label>Purpose of Visit *</label>
                <textarea
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="e.g., Maintenance, Parent meeting, Delivery, etc."
                  required
                />
              </div>

              <button type="submit" className="btn-primary">
                Generate QR & Pre-register
              </button>
            </form>
          )}

          {isLoading ? (
            <div className="loading">Loading registrations...</div>
          ) : registrations.length === 0 ? (
            <div className="empty-state">
              <p>No pre-registered visitors yet.</p>
              <p>Click "Pre-register Visitor" to get started.</p>
            </div>
          ) : (
            <div className="card-list">
              {registrations.map((reg) => (
                <div key={reg.id} className="card">
                  <div className="card-content">
                    <h4>{reg.purpose}</h4>
                    <div className="card-meta">
                      <span>Teacher: {reg.hostTeacherName}</span>
                      <span>Registered: {new Date(reg.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="card-meta">
                      <span className="qr-token">QR: {reg.qrToken.substring(0, 12)}...</span>
                    </div>
                  </div>
                  <div className="card-actions">
                    <button className="btn-secondary">View QR</button>
                    <button className="btn-secondary">Download QR</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
