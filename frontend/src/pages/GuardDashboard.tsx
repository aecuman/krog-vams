import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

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

export const GuardDashboard = () => {
  const navigate = useNavigate()
  const { user, logout, schoolId } = useAuth()
  const [visits, setVisits] = useState<Visit[]>([])
  const [activeTab, setActiveTab] = useState<'qr' | 'walkin' | 'checkout' | 'logs'>('qr')
  const [qrInput, setQrInput] = useState('')
  const [badgeInput, setBadgeInput] = useState('')
  const [walkinForm, setWalkinForm] = useState({
    fullName: '',
    contactPhone: '',
    vehiclePlate: '',
    purpose: '',
  })
  const [message, setMessage] = useState({ type: '', text: '' })

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    if (schoolId) {
      fetchVisits()
    }
  }, [schoolId])

  const fetchVisits = async () => {
    if (!schoolId) return
    try {
      const response = await fetch(`${API_BASE}/schools/${schoolId}/visits`)
      if (response.ok) {
        const data = await response.json()
        setVisits(data.sort((a: Visit, b: Visit) => 
          new Date(b.checkedInAt).getTime() - new Date(a.checkedInAt).getTime()
        ))
      }
    } catch (error) {
      console.error('Failed to fetch visits:', error)
    }
  }

  const handleQrCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schoolId || !qrInput.trim()) {
      setMessage({ type: 'error', text: 'Please enter a QR token' })
      return
    }

    try {
      const response = await fetch(`${API_BASE}/visits/qr-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrToken: qrInput.trim() }),
      })

      if (response.ok) {
        const visit = await response.json()
        setQrInput('')
        setMessage({ type: 'success', text: `✓ Visitor checked in. Badge: ${visit.badgeCode}` })
        fetchVisits()
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.message || 'QR scan failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to process QR scan' })
    }
  }

  const handleWalkinCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schoolId || !walkinForm.fullName || !walkinForm.contactPhone || !walkinForm.purpose) {
      setMessage({ type: 'error', text: 'Please fill in all required fields' })
      return
    }

    try {
      const response = await fetch(`${API_BASE}/visitors/walkin-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId,
          fullName: walkinForm.fullName,
          contactPhoneNumber: walkinForm.contactPhone,
          vehicleLicensePlate: walkinForm.vehiclePlate,
          purposeOfVisit: walkinForm.purpose,
        }),
      })

      if (response.ok) {
        const visit = await response.json()
        setWalkinForm({ fullName: '', contactPhone: '', vehiclePlate: '', purpose: '' })
        setMessage({ type: 'success', text: `✓ Walk-in visitor checked in. Badge: ${visit.badgeCode}` })
        fetchVisits()
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } else {
        setMessage({ type: 'error', text: 'Failed to check in visitor' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to process check-in' })
    }
  }

  const handleBadgeCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!badgeInput.trim()) {
      setMessage({ type: 'error', text: 'Please scan a badge code' })
      return
    }

    try {
      const response = await fetch(`${API_BASE}/visits/badge-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ badgeCode: badgeInput.trim() }),
      })

      if (response.ok) {
        setBadgeInput('')
        setMessage({ type: 'success', text: '✓ Visitor checked out successfully' })
        fetchVisits()
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.message || 'Badge scan failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to process checkout' })
    }
  }

  const activeVisits = visits.filter(v => v.status === 'In')

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0f172a' }}>
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#1e293b', backgroundColor: '#0f172a' }}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="text-orange-500 text-2xl">🛡️</div>
                <span className="text-orange-500 text-sm font-semibold tracking-wide">GATE CHECKPOINT OFFICER</span>
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">Main Perimeter Security</h1>
              <p className="text-gray-400">
                Check-in officer <span className="text-white font-semibold">{user?.name || 'Officer'}</span> 
                <span className="text-gray-600"> (Gate Guard Lead) • Station: Gate1</span>
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setMessage({ type: '', text: '' })}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-full flex items-center gap-2 transition transform hover:scale-105"
              >
                <span>⚠️</span> TRIGGER LOCKDOWN ALERT
              </button>
              <button
                onClick={logout}
                className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Message Alert */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg border ${
            message.type === 'success' 
              ? 'bg-green-900 border-green-700 text-green-200' 
              : 'bg-red-900 border-red-700 text-red-200'
          }`}>
            {message.text}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <button
            onClick={() => setActiveTab('qr')}
            className={`py-4 px-4 rounded-lg font-semibold flex flex-col items-center gap-2 transition ${
              activeTab === 'qr'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <span className="text-2xl">📱</span>
            <span>1. Gate Check-In</span>
          </button>
          <button
            onClick={() => setActiveTab('walkin')}
            className={`py-4 px-4 rounded-lg font-semibold flex flex-col items-center gap-2 transition ${
              activeTab === 'walkin'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <span className="text-2xl">👤</span>
            <span>2. Walk-in Register</span>
          </button>
          <button
            onClick={() => setActiveTab('checkout')}
            className={`py-4 px-4 rounded-lg font-semibold flex flex-col items-center gap-2 transition ${
              activeTab === 'checkout'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <span className="text-2xl">🚪</span>
            <span>3. Gate Check-Out</span>
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`py-4 px-4 rounded-lg font-semibold flex flex-col items-center gap-2 transition relative ${
              activeTab === 'logs'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <span className="text-2xl">📋</span>
            <span>Active Logs ({activeVisits.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8">
          {activeTab === 'qr' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Scan Pre-Registered Visitor / Contractor QR</h2>
                <p className="text-gray-400">Use tablet camera or enter passkey to verify scheduled visitor or contractor.</p>
              </div>
              <form onSubmit={handleQrCheckin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">QR Token / Passkey</label>
                  <input
                    type="text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="Scan QR code or enter token"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-6 rounded-lg flex items-center justify-center gap-2 transition transform hover:scale-105"
                >
                  <span>📱</span> Scan Access QR Code
                </button>
              </form>
            </div>
          )}

          {activeTab === 'walkin' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Walk-in Visitor Registration</h2>
                <p className="text-gray-400">Register an unscheduled visitor or contractor.</p>
              </div>
              <form onSubmit={handleWalkinCheckin} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Full Name *</label>
                    <input
                      type="text"
                      value={walkinForm.fullName}
                      onChange={(e) => setWalkinForm({ ...walkinForm, fullName: e.target.value })}
                      placeholder="Visitor name"
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Contact Phone *</label>
                    <input
                      type="tel"
                      value={walkinForm.contactPhone}
                      onChange={(e) => setWalkinForm({ ...walkinForm, contactPhone: e.target.value })}
                      placeholder="Phone number"
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Vehicle License Plate</label>
                    <input
                      type="text"
                      value={walkinForm.vehiclePlate}
                      onChange={(e) => setWalkinForm({ ...walkinForm, vehiclePlate: e.target.value })}
                      placeholder="License plate"
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Purpose of Visit *</label>
                    <input
                      type="text"
                      value={walkinForm.purpose}
                      onChange={(e) => setWalkinForm({ ...walkinForm, purpose: e.target.value })}
                      placeholder="Purpose"
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg transition transform hover:scale-105"
                >
                  Register Walk-in Visitor
                </button>
              </form>
            </div>
          )}

          {activeTab === 'checkout' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Visitor Check-Out</h2>
                <p className="text-gray-400">Scan visitor badge code to complete check-out.</p>
              </div>
              <form onSubmit={handleBadgeCheckout} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Badge Code</label>
                  <input
                    type="text"
                    value={badgeInput}
                    onChange={(e) => setBadgeInput(e.target.value)}
                    placeholder="Scan badge code"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-6 rounded-lg flex items-center justify-center gap-2 transition transform hover:scale-105"
                >
                  <span>🚪</span> Process Check-Out
                </button>
              </form>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Active Visit Logs</h2>
                <p className="text-gray-400">Currently checked-in visitors and contractors.</p>
              </div>
              {activeVisits.length === 0 ? (
                <div className="text-center py-8 text-gray-400">No active visits</div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {activeVisits.map((visit) => (
                    <div key={visit.id} className="bg-gray-800 border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-white">{visit.purpose}</p>
                          <p className="text-sm text-gray-400">
                            {visit.visitType === 'WalkIn' ? '🚶 Walk-in' : '📋 Pre-registered'}
                          </p>
                        </div>
                        <span className="text-xs bg-yellow-600 text-yellow-100 px-2 py-1 rounded">CHECKED IN</span>
                      </div>
                      <div className="text-xs text-gray-400 space-y-1">
                        <p>Check-in: {new Date(visit.checkedInAt).toLocaleTimeString()}</p>
                        <p>Badge: <code className="bg-gray-900 px-1 rounded">{visit.badgeCode.slice(-8)}</code></p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-8 flex gap-4 justify-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-6 rounded-lg transition"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => navigate('/visitor-history')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-6 rounded-lg transition"
          >
            View Visitor History
          </button>
        </div>
      </div>
    </div>
  )
}
