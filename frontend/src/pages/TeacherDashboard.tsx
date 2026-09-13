import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export const TeacherDashboard = () => {
  const navigate = useNavigate()
  const { user, logout, schoolId } = useAuth()
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    vehiclePlate: '',
    purpose: '',
    hostTeacher: user?.name || '',
  })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [registeredQr, setRegisteredQr] = useState<string | null>(null)
  const [showQr, setShowQr] = useState(false)

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schoolId || !formData.fullName || !formData.phone || !formData.purpose) {
      setMessage({ type: 'error', text: 'Please fill in all required fields' })
      return
    }

    try {
      const response = await fetch(`${API_BASE}/visitors/pre-register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId,
          fullName: formData.fullName,
          phone: formData.phone,
          vehicleLicensePlate: formData.vehiclePlate,
          purposeOfVisit: formData.purpose,
          hostTeacherName: formData.hostTeacher,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        setRegisteredQr(result.qrToken)
        setShowQr(true)
        setMessage({ type: 'success', text: `✓ Visitor "${formData.fullName}" pre-registered successfully!` })
        setFormData({ fullName: '', phone: '', vehiclePlate: '', purpose: '', hostTeacher: user?.name || '' })
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } else {
        setMessage({ type: 'error', text: 'Failed to pre-register visitor' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error registering visitor' })
    }
  }

  const copyQrToken = () => {
    if (registeredQr) {
      navigator.clipboard.writeText(registeredQr)
      alert('QR token copied to clipboard!')
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0f172a' }}>
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#1e293b', backgroundColor: '#0f172a' }}>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="text-purple-500 text-2xl">📚</div>
                <span className="text-purple-500 text-sm font-semibold tracking-wide">TEACHER</span>
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">Visitor Pre-Registration</h1>
              <p className="text-gray-400">
                Teacher <span className="text-white font-semibold">{user?.name || 'Teacher'}</span>
              </p>
            </div>
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg border ${
            message.type === 'success'
              ? 'bg-green-900 border-green-700 text-green-200'
              : 'bg-red-900 border-red-700 text-red-200'
          }`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Registration Form */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-6">Register New Visitor</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Visitor Full Name *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Enter visitor name"
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Phone Number *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Enter phone number"
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Vehicle License Plate</label>
                <input
                  type="text"
                  value={formData.vehiclePlate}
                  onChange={(e) => setFormData({ ...formData, vehiclePlate: e.target.value })}
                  placeholder="License plate (optional)"
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Purpose of Visit *</label>
                <select
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  required
                >
                  <option value="">Select purpose</option>
                  <option value="Class Visitor">Class Visitor</option>
                  <option value="Parent/Guardian">Parent/Guardian</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Delivery">Delivery</option>
                  <option value="Contractor">Contractor</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Host Teacher</label>
                <input
                  type="text"
                  value={formData.hostTeacher}
                  disabled
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 text-gray-300 rounded-lg cursor-not-allowed"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition transform hover:scale-105"
              >
                <span>✓</span> Register Visitor
              </button>
            </form>
          </div>

          {/* QR Token Display */}
          {registeredQr && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-8">
              <h2 className="text-2xl font-bold text-white mb-6">QR Token Generated</h2>
              <div className="space-y-6">
                <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 text-center">
                  <p className="text-gray-400 mb-4">Visitor Name</p>
                  <p className="text-2xl font-bold text-white mb-6">{formData.fullName}</p>
                  
                  <p className="text-gray-400 mb-2 text-sm">Access QR Token</p>
                  <div className="bg-white p-4 rounded-lg mb-4 inline-block">
                    <p className="font-mono text-sm text-black break-all">{registeredQr}</p>
                  </div>

                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={copyQrToken}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition flex-1"
                    >
                      📋 Copy Token
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition flex-1"
                    >
                      🖨️ Print
                    </button>
                  </div>
                </div>

                <div className="bg-blue-900 border border-blue-700 rounded-lg p-4">
                  <p className="text-blue-200 text-sm">
                    <strong>ℹ️ Instructions:</strong> Share this QR token with your visitor. They can present it at the gate for quick check-in.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setRegisteredQr(null)
                    setShowQr(false)
                  }}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition"
                >
                  Register Another Visitor
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => navigate('/pre-registered')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            View My Registrations
          </button>
          <button
            onClick={() => navigate('/visitor-history')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            Visitor History
          </button>
        </div>
      </div>
    </div>
  )
}
