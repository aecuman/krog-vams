import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

interface Visit {
  id: string
  visitorId: string
  visitType: 'WalkIn' | 'PreRegistered'
  purpose: string
  checkedInAt: string
  checkedOutAt?: string
  status: 'In' | 'Out'
  badgeCode: string
}

interface Visitor {
  id: string
  fullName: string
  phone: string
  vehicleLicensePlate: string
}

export const GuardDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [visits, setVisits] = useState<Visit[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'checkin' | 'checkout' | 'logs'>('checkin')
  const [walkinForm, setWalkinForm] = useState({
    fullName: '',
    contactPhone: '',
    vehiclePlate: '',
    purpose: '',
  })
  const [qrCode, setQrCode] = useState('')
  const [badgeCode, setBadgeCode] = useState('')

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    if (user?.schoolId) {
      fetchVisits()
    }
  }, [user?.schoolId])

  const fetchVisits = async () => {
    if (!user?.schoolId) return
    try {
      setIsLoading(true)
      const response = await fetch(`${API_BASE}/schools/${user.schoolId}/visits`)
      if (response.ok) {
        const data = await response.json()
        setVisits(data)
      }
    } catch (err) {
      setError('Failed to load visits')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleWalkInCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.schoolId) return

    try {
      const response = await fetch(`${API_BASE}/visitors/walkin-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: user.schoolId,
          fullName: walkinForm.fullName,
          contactPhoneNumber: walkinForm.contactPhone,
          vehicleLicensePlate: walkinForm.vehiclePlate,
          purposeOfVisit: walkinForm.purpose,
        }),
      })

      if (response.ok) {
        setWalkinForm({ fullName: '', contactPhone: '', vehiclePlate: '', purpose: '' })
        fetchVisits()
        alert('Walk-in visitor checked in successfully!')
      } else {
        setError('Failed to check in visitor')
      }
    } catch (err) {
      setError('Failed to check in visitor')
      console.error(err)
    }
  }

  const handleQrCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qrCode.trim()) return

    try {
      const response = await fetch(`${API_BASE}/visits/qr-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qrToken: qrCode.trim(),
        }),
      })

      if (response.ok) {
        setQrCode('')
        fetchVisits()
        alert('QR check-in successful!')
      } else {
        setError('Invalid QR code')
      }
    } catch (err) {
      setError('Failed to process QR check-in')
      console.error(err)
    }
  }

  const handleBadgeCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!badgeCode.trim()) return

    try {
      const response = await fetch(`${API_BASE}/visits/badge-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          badgeCode: badgeCode.trim(),
        }),
      })

      if (response.ok) {
        setBadgeCode('')
        fetchVisits()
        alert('Visitor checked out successfully!')
      } else {
        setError('Invalid badge code')
      }
    } catch (err) {
      setError('Failed to process badge checkout')
      console.error(err)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  if (user?.role !== 'Guard') {
    return <div>Unauthorized</div>
  }

  const activeVisits = visits.filter(v => v.status === 'In')
  const completedVisits = visits.filter(v => v.status === 'Out')

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <div className="brand-icon">🚪</div>
          <h1>Guard Dashboard - Gate Operations</h1>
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
          <p>Manage visitor check-in and check-out operations.</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="card-icon">📍</div>
            <h3>Active Visitors</h3>
            <p>{activeVisits.length} currently in</p>
            <button className="card-btn">View</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">✓</div>
            <h3>Today's Departures</h3>
            <p>{completedVisits.length} checked out</p>
            <button className="card-btn">View</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">📊</div>
            <h3>Activity Log</h3>
            <p>View all operations</p>
            <button className="card-btn" onClick={() => setActiveTab('logs')}>View Logs</button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="tabs">
          <button className={`tab ${activeTab === 'checkin' ? 'active' : ''}`} onClick={() => setActiveTab('checkin')}>
            Check-in Operations
          </button>
          <button className={`tab ${activeTab === 'checkout' ? 'active' : ''}`} onClick={() => setActiveTab('checkout')}>
            Check-out Operations
          </button>
          <button className={`tab ${activeTab === 'logs' ? 'active' : ''}`} onClick={() => setActiveTab('logs')}>
            Activity Logs
          </button>
        </div>

        {/* Check-in Section */}
        {activeTab === 'checkin' && (
          <div className="section">
            <div className="section-header">
              <h3>Visitor Check-in</h3>
            </div>

            {/* Walk-in Check-in Form */}
            <div className="card">
              <h4>Walk-in Visitor Check-in</h4>
              <form onSubmit={handleWalkInCheckin} className="form">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    value={walkinForm.fullName}
                    onChange={(e) => setWalkinForm({ ...walkinForm, fullName: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Contact Phone Number *</label>
                  <input
                    type="tel"
                    value={walkinForm.contactPhone}
                    onChange={(e) => setWalkinForm({ ...walkinForm, contactPhone: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Vehicle License Plate *</label>
                  <input
                    type="text"
                    value={walkinForm.vehiclePlate}
                    onChange={(e) => setWalkinForm({ ...walkinForm, vehiclePlate: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Purpose of Visit *</label>
                  <textarea
                    value={walkinForm.purpose}
                    onChange={(e) => setWalkinForm({ ...walkinForm, purpose: e.target.value })}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary">
                  Check-in Walk-in Visitor
                </button>
              </form>
            </div>

            {/* QR Check-in */}
            <div className="card">
              <h4>Pre-registered QR Check-in</h4>
              <form onSubmit={handleQrCheckin} className="form">
                <div className="form-group">
                  <label>Scan QR Code *</label>
                  <input
                    type="text"
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="Point scanner at QR code..."
                    autoFocus
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Process QR Check-in
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Check-out Section */}
        {activeTab === 'checkout' && (
          <div className="section">
            <div className="section-header">
              <h3>Visitor Check-out</h3>
            </div>

            <div className="card">
              <h4>Badge Scan Check-out</h4>
              <form onSubmit={handleBadgeCheckout} className="form">
                <div className="form-group">
                  <label>Scan Badge Code *</label>
                  <input
                    type="text"
                    value={badgeCode}
                    onChange={(e) => setBadgeCode(e.target.value)}
                    placeholder="Point scanner at badge..."
                    autoFocus
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Process Check-out
                </button>
              </form>
            </div>

            {/* Active Visitors List */}
            <div className="card">
              <h4>Active Visitors (Check-out Available)</h4>
              {isLoading ? (
                <div className="loading">Loading...</div>
              ) : activeVisits.length === 0 ? (
                <div className="empty-state">No active visitors</div>
              ) : (
                <div className="visitor-list">
                  {activeVisits.map((visit) => (
                    <div key={visit.id} className="visitor-item">
                      <div>
                        <p><strong>Badge: {visit.badgeCode}</strong></p>
                        <p>Type: {visit.visitType}</p>
                        <p>Purpose: {visit.purpose}</p>
                        <p>Checked in: {new Date(visit.checkedInAt).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Logs Section */}
        {activeTab === 'logs' && (
          <div className="section">
            <div className="section-header">
              <h3>Activity Logs</h3>
            </div>

            {isLoading ? (
              <div className="loading">Loading logs...</div>
            ) : visits.length === 0 ? (
              <div className="empty-state">No activity</div>
            ) : (
              <div className="log-list">
                {visits.map((visit) => (
                  <div key={visit.id} className="log-item">
                    <div className="log-status" data-status={visit.status}>
                      {visit.status === 'In' ? '✓ IN' : '✓ OUT'}
                    </div>
                    <div className="log-content">
                      <p><strong>{visit.visitType}</strong> - {visit.purpose}</p>
                      <p>Check-in: {new Date(visit.checkedInAt).toLocaleString()}</p>
                      {visit.checkedOutAt && (
                        <p>Check-out: {new Date(visit.checkedOutAt).toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
