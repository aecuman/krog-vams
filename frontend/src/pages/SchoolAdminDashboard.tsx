import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

interface User {
  id: string
  name: string
  email: string
  phone: string
  role: 'Guard' | 'Teacher'
  active: boolean
}

export const SchoolAdminDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Guard' as 'Guard' | 'Teacher',
  })

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  useEffect(() => {
    if (user?.schoolId) {
      fetchUsers()
    }
  }, [user?.schoolId])

  const fetchUsers = async () => {
    if (!user?.schoolId) return
    try {
      setIsLoading(true)
      const response = await fetch(`${API_BASE}/schools/${user.schoolId}/users`)
      if (response.ok) {
        const data = await response.json()
        // Filter to show only Guard and Teacher roles
        setUsers(data.filter((u: User) => u.role === 'Guard' || u.role === 'Teacher'))
      }
    } catch (err) {
      setError('Failed to load users')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.schoolId) return

    try {
      const response = await fetch(`${API_BASE}/schools/${user.schoolId}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: formData.role,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          twoFactorEnabled: false,
        }),
      })

      if (response.ok) {
        setFormData({ name: '', email: '', phone: '', role: 'Guard' })
        setShowCreateUser(false)
        fetchUsers()
      }
    } catch (err) {
      setError('Failed to create user')
      console.error(err)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  if (user?.role !== 'SchoolAdmin') {
    return <div>Unauthorized</div>
  }

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <div className="brand-icon">🏫</div>
          <h1>School Admin Dashboard</h1>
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
          <p>Manage school users and operations.</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="card-icon">👥</div>
            <h3>Guards</h3>
            <p>{users.filter(u => u.role === 'Guard').length} registered</p>
            <button className="card-btn">View All</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">👨‍🏫</div>
            <h3>Teachers</h3>
            <p>{users.filter(u => u.role === 'Teacher').length} registered</p>
            <button className="card-btn">View All</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">📊</div>
            <h3>Activity Logs</h3>
            <p>System activity and audit trail</p>
            <button className="card-btn">View Logs</button>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">⚙️</div>
            <h3>Settings</h3>
            <p>School configuration</p>
            <button className="card-btn">Configure</button>
          </div>
        </div>

        <div className="section">
          <div className="section-header">
            <h3>User Management</h3>
            <button className="btn-primary" onClick={() => setShowCreateUser(!showCreateUser)}>
              {showCreateUser ? 'Cancel' : '+ Add User'}
            </button>
          </div>

          {showCreateUser && (
            <form className="card form" onSubmit={handleCreateUser}>
              <div className="form-group">
                <label>User Type</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as 'Guard' | 'Teacher' })}
                >
                  <option value="Guard">Guard</option>
                  <option value="Teacher">Teacher</option>
                </select>
              </div>

              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="btn-primary">
                Create User
              </button>
            </form>
          )}

          {isLoading ? (
            <div className="loading">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="empty-state">No users found</div>
          ) : (
            <div className="card-list">
              {users.map((u) => (
                <div key={u.id} className="card">
                  <div className="card-content">
                    <h4>{u.name}</h4>
                    <div className="card-meta">
                      <span>Role: {u.role}</span>
                      <span>Email: {u.email}</span>
                      <span>Phone: {u.phone}</span>
                    </div>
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
