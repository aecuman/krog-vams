import { useState, useEffect } from 'react'
import '../styles/theme.css'
import '../styles/guard-dashboard.css'

type Tab = 'check-in' | 'walkin' | 'checkout' | 'logs'

interface Visit {
  id: string
  visitorName: string
  visitorType: 'Walk-In' | 'Pre-Registered'
  purpose: string
  status: 'In' | 'Out'
  checkedInAt: string
  checkedOutAt?: string
  passkey?: string
  equipment?: string
}

export const GuardDashboard = () => {
  const [activeTab, setActiveTab] = useState<Tab>('check-in')
  
  // Form states
  const [qrCode, setQrCode] = useState('')
  const [badgeCode, setBadgeCode] = useState('')
  const [walkinForm, setWalkinForm] = useState({
    fullName: '',
    contactPhone: '',
    vehiclePlate: '',
    purpose: '',
  })
  
  const [message, setMessage] = useState<{ type: 'success' | 'error' | ''; text: string }>({ type: '', text: '' })
  const [activeVisits, setActiveVisits] = useState<Visit[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Fetch active visits on component mount
  useEffect(() => {
    fetchActiveVisits()
  }, [])

  const fetchActiveVisits = async () => {
    setIsLoading(true)
    try {
      // TODO: Connect to backend endpoint: GET /visits/active
      // const response = await fetch(`${API_BASE}/visits/active`)
      // if (response.ok) {
      //   const data = await response.json()
      //   setActiveVisits(data)
      // }
      setActiveVisits([])
    } catch (error) {
      console.error('Failed to fetch visits:', error)
      setMessage({ type: 'error', text: 'Failed to load active visits' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleQrCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qrCode.trim()) {
      setMessage({ type: 'error', text: 'Please scan or enter a QR code' })
      return
    }
    
    try {
      // TODO: Connect to backend endpoint: POST /visits/qr-checkin
      // const response = await fetch(`${API_BASE}/visits/qr-checkin`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ qrToken: qrCode.trim() })
      // })
      // if (response.ok) {
      //   setMessage({ type: 'success', text: `✓ Visitor checked in successfully` })
      //   setQrCode('')
      //   fetchActiveVisits()
      // } else {
      //   setMessage({ type: 'error', text: 'QR scan failed' })
      // }
      
      setMessage({ type: 'success', text: `✓ QR code ready: ${qrCode}` })
      setQrCode('')
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to process QR scan' })
    }
    
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  const handleWalkinCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!walkinForm.fullName || !walkinForm.contactPhone || !walkinForm.purpose) {
      setMessage({ type: 'error', text: 'Please fill all required fields' })
      return
    }
    
    try {
      // TODO: Connect to backend endpoint: POST /visits/walkin-checkin
      // const response = await fetch(`${API_BASE}/visits/walkin-checkin`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     fullName: walkinForm.fullName,
      //     contactPhone: walkinForm.contactPhone,
      //     vehiclePlate: walkinForm.vehiclePlate,
      //     purpose: walkinForm.purpose
      //   })
      // })
      // if (response.ok) {
      //   setMessage({ type: 'success', text: '✓ Walk-in visitor registered successfully' })
      //   setWalkinForm({ fullName: '', contactPhone: '', vehiclePlate: '', purpose: '' })
      //   fetchActiveVisits()
      // } else {
      //   setMessage({ type: 'error', text: 'Failed to register visitor' })
      // }
      
      setMessage({ type: 'success', text: `✓ Walk-in visitor ready: ${walkinForm.fullName}` })
      setWalkinForm({ fullName: '', contactPhone: '', vehiclePlate: '', purpose: '' })
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to process check-in' })
    }
    
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  const handleBadgeCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!badgeCode.trim()) {
      setMessage({ type: 'error', text: 'Please scan a badge code' })
      return
    }
    
    try {
      // TODO: Connect to backend endpoint: POST /visits/badge-checkout
      // const response = await fetch(`${API_BASE}/visits/badge-checkout`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ badgeCode: badgeCode.trim() })
      // })
      // if (response.ok) {
      //   setMessage({ type: 'success', text: '✓ Visitor checked out successfully' })
      //   setBadgeCode('')
      //   fetchActiveVisits()
      // } else {
      //   setMessage({ type: 'error', text: 'Invalid badge code' })
      // }
      
      setMessage({ type: 'success', text: `✓ Badge processed: ${badgeCode}` })
      setBadgeCode('')
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to process checkout' })
    }
    
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  return (
    <div className="guard-dashboard-container">
      {/* Main content without header/footer nav */}
      <div className="guard-dashboard-content">
        {/* Message Alert */}
        {message.text && (
          <div className={`guard-message-alert ${message.type}`}>
            {message.type === 'success' && '✓'} {message.text}
          </div>
        )}

        {/* TAB NAVIGATION */}
        <div className="guard-tabs-container">
          <button
            onClick={() => setActiveTab('check-in')}
            className={`guard-tab-button ${activeTab === 'check-in' ? 'active' : ''}`}
          >
            <span className="guard-tab-icon">📱</span>
            <span className="guard-tab-label">1. Gate Check-In</span>
          </button>
          <button
            onClick={() => setActiveTab('walkin')}
            className={`guard-tab-button ${activeTab === 'walkin' ? 'active' : ''}`}
          >
            <span className="guard-tab-icon">👤</span>
            <span className="guard-tab-label">2. Walk-in Register</span>
          </button>
          <button
            onClick={() => setActiveTab('checkout')}
            className={`guard-tab-button ${activeTab === 'checkout' ? 'active' : ''}`}
          >
            <span className="guard-tab-icon">🚪</span>
            <span className="guard-tab-label">3. Gate Check-Out</span>
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`guard-tab-button ${activeTab === 'logs' ? 'active' : ''}`}
          >
            <span className="guard-tab-icon">📋</span>
            <span className="guard-tab-label">Active Logs ({activeVisits.length})</span>
          </button>
        </div>

        {/* TAB CONTENT */}
        <div className="guard-tab-content">
          {/* GATE CHECK-IN */}
          {activeTab === 'check-in' && (
            <div className="guard-section">
              <div className="guard-section-header">
                <h2>Scan Pre-Registered Visitor / Contractor QR</h2>
                <p>Use tablet camera or enter passkey to verify scheduled visitor or contractor.</p>
              </div>
              <form onSubmit={handleQrCheckin} className="guard-form">
                <div className="guard-form-group">
                  <label>QR Token / Passkey</label>
                  <input
                    type="text"
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="Scan QR code or enter token"
                    autoFocus
                  />
                </div>
                <button type="submit" className="btn-primary btn-lg guard-action-btn">
                  <span>📱</span> Scan Access QR Code
                </button>
              </form>
            </div>
          )}

          {/* WALK-IN REGISTER */}
          {activeTab === 'walkin' && (
            <div className="guard-section">
              <div className="guard-section-header">
                <h2>Walk-in Visitor Registration</h2>
                <p>Register an unscheduled visitor or contractor.</p>
              </div>
              <form onSubmit={handleWalkinCheckin} className="guard-form">
                <div className="guard-form-grid">
                  <div className="guard-form-group">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      value={walkinForm.fullName}
                      onChange={(e) => setWalkinForm({ ...walkinForm, fullName: e.target.value })}
                      placeholder="Visitor full name"
                      required
                    />
                  </div>
                  <div className="guard-form-group">
                    <label>Contact Phone *</label>
                    <input
                      type="tel"
                      value={walkinForm.contactPhone}
                      onChange={(e) => setWalkinForm({ ...walkinForm, contactPhone: e.target.value })}
                      placeholder="Phone number"
                      required
                    />
                  </div>
                  <div className="guard-form-group">
                    <label>Vehicle License Plate</label>
                    <input
                      type="text"
                      value={walkinForm.vehiclePlate}
                      onChange={(e) => setWalkinForm({ ...walkinForm, vehiclePlate: e.target.value })}
                      placeholder="License plate (optional)"
                    />
                  </div>
                  <div className="guard-form-group">
                    <label>Purpose of Visit *</label>
                    <input
                      type="text"
                      value={walkinForm.purpose}
                      onChange={(e) => setWalkinForm({ ...walkinForm, purpose: e.target.value })}
                      placeholder="Purpose of visit"
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary btn-lg guard-action-btn">
                  Register Walk-in Visitor
                </button>
              </form>
            </div>
          )}

          {/* GATE CHECK-OUT */}
          {activeTab === 'checkout' && (
            <div className="guard-section">
              <div className="guard-section-header">
                <h2>Scan Departing Visitor / Contractor Badge</h2>
                <p>Scan badge code to complete visitor check-out.</p>
              </div>
              <form onSubmit={handleBadgeCheckout} className="guard-form">
                <div className="guard-form-group">
                  <label>Badge Code</label>
                  <input
                    type="text"
                    value={badgeCode}
                    onChange={(e) => setBadgeCode(e.target.value)}
                    placeholder="Scan badge code"
                    autoFocus
                  />
                </div>
                <button type="submit" className="btn-primary btn-lg guard-action-btn">
                  <span>🚪</span> Process Check-Out
                </button>
              </form>
            </div>
          )}

          {/* ACTIVE LOGS */}
          {activeTab === 'logs' && (
            <div className="guard-section">
              <div className="guard-section-header">
                <h2>Active Visit Logs</h2>
                <p>Currently checked-in visitors and contractors</p>
              </div>
              {isLoading ? (
                <div className="guard-empty-state">Loading active visits...</div>
              ) : activeVisits.length === 0 ? (
                <div className="guard-empty-state">No active visits</div>
              ) : (
                <div className="guard-logs-table">
                  <div className="guard-table-header">
                    <div>VISITOR</div>
                    <div>TYPE</div>
                    <div>STATUS</div>
                    <div>VEHICLE / TOOLS</div>
                    <div>PASSKEY</div>
                  </div>
                  {activeVisits.map((visit) => (
                    <div key={visit.id} className="guard-table-row">
                      <div className="guard-table-cell">
                        <div className="guard-visitor-name">{visit.visitorName}</div>
                        <div className="guard-visitor-purpose">{visit.purpose}</div>
                      </div>
                      <div className="guard-table-cell">
                        <span className="guard-type-badge">{visit.visitorType}</span>
                      </div>
                      <div className="guard-table-cell">
                        <span className={`guard-status-badge ${visit.status.toLowerCase()}`}>
                          {visit.status === 'In' ? '🟢 CHECKED IN' : '⚫ CHECKED OUT'}
                        </span>
                      </div>
                      <div className="guard-table-cell">
                        <div className="guard-equipment-info">{visit.equipment || '—'}</div>
                      </div>
                      <div className="guard-table-cell">
                        <code className="guard-passkey">{visit.passkey}</code>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
