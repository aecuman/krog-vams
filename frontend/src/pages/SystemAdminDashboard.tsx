import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface School {
  id: string
  name: string
  active: boolean
  createdAt: string
}

export const SystemAdminDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [schools, setSchools] = useState<School[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
  })
  const [message, setMessage] = useState({ type: '', text: '' })

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    fetchSchools()
  }, [])

  const fetchSchools = async () => {
    try {
      const response = await fetch(`${API_BASE}/schools`)
      if (response.ok) {
        const data = await response.json()
        setSchools(data)
      }
    } catch (error) {
      console.error('Failed to fetch schools:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name || !formData.adminEmail) {
      setMessage({ type: 'error', text: 'Please fill in all required fields' })
      return
    }

    try {
      const response = await fetch(`${API_BASE}/system-admin/schools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          schoolAdminName: formData.adminName,
          schoolAdminEmail: formData.adminEmail,
          schoolAdminPhone: formData.adminPhone,
        }),
      })

      if (response.ok) {
        setMessage({ type: 'success', text: `✓ School "${formData.name}" created successfully!` })
        setFormData({ name: '', adminName: '', adminEmail: '', adminPhone: '' })
        setShowForm(false)
        fetchSchools()
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } else {
        setMessage({ type: 'error', text: 'Failed to create school' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error creating school' })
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
                <div className="text-blue-500 text-2xl">🔧</div>
                <span className="text-blue-500 text-sm font-semibold tracking-wide">SYSTEM ADMINISTRATOR</span>
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">School Management</h1>
              <p className="text-gray-400">
                Logged in as <span className="text-white font-semibold">{user?.name || 'Admin'}</span>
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

        {/* Action Button */}
        {!showForm && (
          <div className="mb-8">
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg flex items-center gap-2 transition transform hover:scale-105"
            >
              <span>➕</span> Create New School
            </button>
          </div>
        )}

        {/* Create School Form */}
        {showForm && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 mb-8">
            <h2 className="text-2xl font-bold text-white mb-6">Create New School</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">School Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="School name"
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">School Admin Name *</label>
                  <input
                    type="text"
                    value={formData.adminName}
                    onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                    placeholder="Admin name"
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Admin Email *</label>
                  <input
                    type="email"
                    value={formData.adminEmail}
                    onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                    placeholder="admin@school.edu"
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Admin Phone</label>
                  <input
                    type="tel"
                    value={formData.adminPhone}
                    onChange={(e) => setFormData({ ...formData, adminPhone: e.target.value })}
                    placeholder="Phone number"
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-4 mt-6">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition"
                >
                  Create School
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-6 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Schools Grid */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">Active Schools ({schools.length})</h2>
          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading schools...</div>
          ) : schools.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No schools found. Create your first school.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {schools.map((school) => (
                <div
                  key={school.id}
                  className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-blue-500 hover:shadow-lg hover:shadow-blue-500/20 transition cursor-pointer"
                  onClick={() => navigate(`/school/${school.id}`)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-white">{school.name}</h3>
                    <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                      school.active
                        ? 'bg-green-900 text-green-200'
                        : 'bg-red-900 text-red-200'
                    }`}>
                      {school.active ? '✓ Active' : '✗ Inactive'}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm mb-4">
                    Created: {new Date(school.createdAt).toLocaleDateString()}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/school-profile`)
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition text-sm"
                  >
                    Manage School
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500">
          <p>KROG VAMS System Administration Console</p>
        </div>
      </div>
    </div>
  )
}
