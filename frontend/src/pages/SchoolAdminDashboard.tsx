import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface User {
  id: string
  name: string
  email: string
  phone: string
  role: string
  twoFactorEnabled: boolean
  active: boolean
}

interface Visit {
  id: string
  status: 'In' | 'Out'
  checkedInAt: string
}

export const SchoolAdminDashboard = () => {
  const navigate = useNavigate()
  const { user, logout, schoolId } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [visits, setVisits] = useState<Visit[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'users' | 'activity' | 'reports'>('users')

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    if (schoolId) {
      fetchData()
    }
  }, [schoolId])

  const fetchData = async () => {
    if (!schoolId) return
    try {
      const [usersRes, visitsRes] = await Promise.all([
        fetch(`${API_BASE}/schools/${schoolId}/users`),
        fetch(`${API_BASE}/schools/${schoolId}/visits`),
      ])

      if (usersRes.ok) {
        const usersData = await usersRes.json()
        setUsers(usersData)
      }

      if (visitsRes.ok) {
        const visitsData = await visitsRes.json()
        setVisits(visitsData)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const activeVisits = visits.filter(v => v.status === 'In')
  const guards = users.filter(u => u.role === 'Guard')
  const teachers = users.filter(u => u.role === 'Teacher')
  const usersWithMfa = users.filter(u => u.twoFactorEnabled)

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0f172a' }}>
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#1e293b', backgroundColor: '#0f172a' }}>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="text-green-500 text-2xl">👔</div>
                <span className="text-green-500 text-sm font-semibold tracking-wide">SCHOOL ADMINISTRATOR</span>
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">School Management Dashboard</h1>
              <p className="text-gray-400">
                Administrator <span className="text-white font-semibold">{user?.name || 'Admin'}</span>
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

      {/* Stats */}
      <div className="border-b" style={{ borderColor: '#1e293b', backgroundColor: '#1a2332' }}>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-gray-400 text-sm mb-1">Active Visits</p>
              <p className="text-3xl font-bold text-yellow-400">{activeVisits.length}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-gray-400 text-sm mb-1">Guards</p>
              <p className="text-3xl font-bold text-blue-400">{guards.length}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-gray-400 text-sm mb-1">Teachers</p>
              <p className="text-3xl font-bold text-purple-400">{teachers.length}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-gray-400 text-sm mb-1">2FA Enabled</p>
              <p className="text-3xl font-bold text-green-400">{usersWithMfa.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Tab Navigation */}
        <div className="flex gap-4 mb-8 border-b border-gray-800">
          <button
            onClick={() => setActiveTab('users')}
            className={`py-3 px-6 font-semibold transition border-b-2 ${
              activeTab === 'users'
                ? 'text-green-400 border-green-500'
                : 'text-gray-400 border-transparent hover:text-gray-300'
            }`}
          >
            👥 User Management
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`py-3 px-6 font-semibold transition border-b-2 ${
              activeTab === 'activity'
                ? 'text-green-400 border-green-500'
                : 'text-gray-400 border-transparent hover:text-gray-300'
            }`}
          >
            📋 Activity Logs
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`py-3 px-6 font-semibold transition border-b-2 ${
              activeTab === 'reports'
                ? 'text-green-400 border-green-500'
                : 'text-gray-400 border-transparent hover:text-gray-300'
            }`}
          >
            📊 Reports
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">Loading...</div>
        ) : (
          <>
            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-white">School Staff ({users.length})</h2>
                  <button
                    onClick={() => navigate('/user-management')}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition"
                  >
                    + Add User
                  </button>
                </div>

                {users.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">No staff members. Add your first user.</div>
                ) : (
                  <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-800 border-b border-gray-700">
                          <tr>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Name</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Email</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Role</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">2FA</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                          {users.map((u) => (
                            <tr key={u.id} className="hover:bg-gray-800 transition">
                              <td className="px-6 py-4 text-white font-medium">{u.name}</td>
                              <td className="px-6 py-4 text-gray-400">{u.email}</td>
                              <td className="px-6 py-4">
                                <span className="text-xs px-3 py-1 rounded-full font-semibold bg-blue-900 text-blue-200">
                                  {u.role}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                {u.twoFactorEnabled ? (
                                  <span className="text-green-400">✓</span>
                                ) : (
                                  <span className="text-gray-500">—</span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                                  u.active
                                    ? 'bg-green-900 text-green-200'
                                    : 'bg-red-900 text-red-200'
                                }`}>
                                  {u.active ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Activity Logs Tab */}
            {activeTab === 'activity' && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">Activity Logs</h2>
                <button
                  onClick={() => navigate('/activity-logs')}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition"
                >
                  View Full Logs
                </button>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">School Reports</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Active Visits Today</h3>
                    <p className="text-4xl font-bold text-yellow-400">{activeVisits.length}</p>
                  </div>
                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Staff Security Compliance</h3>
                    <p className="text-4xl font-bold text-green-400">{Math.round((usersWithMfa.length / users.length) * 100 || 0)}%</p>
                    <p className="text-gray-400 text-sm mt-2">with 2FA enabled</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer Actions */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => navigate('/school-profile')}
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            School Settings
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
