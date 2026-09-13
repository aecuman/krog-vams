import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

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
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateSchool, setShowCreateSchool] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
  })

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    fetchSchools()
  }, [])

  const fetchSchools = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`${API_BASE}/schools`)
      if (response.ok) {
        const data = await response.json()
        setSchools(data)
      }
    } catch (err) {
      setError('Failed to load schools')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault()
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
        setFormData({ name: '', adminName: '', adminEmail: '', adminPhone: '' })
        setShowCreateSchool(false)
        fetchSchools()
      }
    } catch (err) {
      setError('Failed to create school')
      console.error(err)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  if (user?.role !== 'SystemAdmin') {
    return <div>Unauthorized</div>
  }

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <div className="brand-icon">🛡️</div>
          <h1>KROG VAMS - System Admin</h1>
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
          <p>Manage all schools in the KROG VAMS system.</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="section">
          <div className="section-header">
            <h3>Schools Management</h3>
            <button className="btn-primary" onClick={() => setShowCreateSchool(!showCreateSchool)}>
              {showCreateSchool ? 'Cancel' : '+ Create School'}
            </button>
          </div>

          {showCreateSchool && (
            <form className="card form" onSubmit={handleCreateSchool}>
              <div className="form-group">
                <label>School Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>School Admin Name</label>
                <input
                  type="text"
                  value={formData.adminName}
                  onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>School Admin Email</label>
                <input
                  type="email"
                  value={formData.adminEmail}
                  onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>School Admin Phone</label>
                <input
                  type="tel"
                  value={formData.adminPhone}
                  onChange={(e) => setFormData({ ...formData, adminPhone: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="btn-primary">
                Create School
              </button>
            </form>
          )}

          {isLoading ? (
            <div className="loading">Loading schools...</div>
          ) : schools.length === 0 ? (
            <div className="empty-state">No schools found</div>
          ) : (
            <div className="card-list">
              {schools.map((school) => (
                <div key={school.id} className="card">
                  <div className="card-content">
                    <h4>{school.name}</h4>
                    <div className="card-meta">
                      <span>Status: {school.active ? '✓ Active' : '✗ Inactive'}</span>
                      <span>Created: {new Date(school.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="card-actions">
                    <button className="btn-secondary" onClick={() => navigate(`/school/${school.id}`)}>
                      View Details
                    </button>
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
