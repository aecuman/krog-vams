import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type School = {
  id: string
  name: string
}

type UserRole = 'SystemAdmin' | 'SchoolAdmin' | 'Guard' | 'Teacher'

type User = {
  id: string
  schoolId: string
  role: UserRole
  name: string
  email: string
  phone: string
  active: boolean
  twoFactorEnabled: boolean
}

type Visit = {
  id: string
  schoolId: string
  visitorId: string
  visitType: 'WalkIn' | 'PreRegistered'
  purpose: string
  hostTeacherName?: string
  qrToken?: string
  checkedInAt: string
  checkedOutAt?: string
  status: 'In' | 'Out'
  badgeCode: string
}

type ActivityLog = {
  id: string
  action: string
  details: string
  timestamp: string
}

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

const roles: UserRole[] = ['SystemAdmin', 'SchoolAdmin', 'Guard', 'Teacher']

function App() {
  const [selectedRole, setSelectedRole] = useState<UserRole>('Guard')
  const [schools, setSchools] = useState<School[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [visits, setVisits] = useState<Visit[]>([])
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [message, setMessage] = useState('Ready')
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('')

  const [schoolName, setSchoolName] = useState('')
  const [schoolAdminName, setSchoolAdminName] = useState('')
  const [schoolAdminEmail, setSchoolAdminEmail] = useState('')
  const [schoolAdminPhone, setSchoolAdminPhone] = useState('')

  const [newUserRole, setNewUserRole] = useState<'Guard' | 'Teacher'>('Guard')
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserPhone, setNewUserPhone] = useState('')
  const [newUser2Fa, setNewUser2Fa] = useState(false)

  const [walkInName, setWalkInName] = useState('')
  const [walkInPhone, setWalkInPhone] = useState('')
  const [walkInPlate, setWalkInPlate] = useState('')
  const [walkInPurpose, setWalkInPurpose] = useState('')
  const [qrToken, setQrToken] = useState('')
  const [badgeCode, setBadgeCode] = useState('')

  const [preRegName, setPreRegName] = useState('')
  const [preRegPhone, setPreRegPhone] = useState('')
  const [preRegPlate, setPreRegPlate] = useState('')
  const [preRegPurpose, setPreRegPurpose] = useState('')
  const [preRegHostTeacher, setPreRegHostTeacher] = useState('')

  const selectedSchoolName = useMemo(
    () => schools.find((x) => x.id === selectedSchoolId)?.name ?? 'No school selected',
    [schools, selectedSchoolId],
  )

  async function api<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
      ...options,
    })

    if (!response.ok) {
      const data = await response.json().catch(() => ({ message: 'Request failed' }))
      throw new Error(data.message ?? 'Request failed')
    }

    return (await response.json()) as T
  }

  async function loadSchools() {
    try {
      const data = await api<School[]>('/schools')
      setSchools(data)
      if (!selectedSchoolId && data[0]) {
        setSelectedSchoolId(data[0].id)
      }
      setMessage(`Loaded ${data.length} school(s)`)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function loadSchoolData(schoolId: string) {
    if (!schoolId) return
    try {
      const [schoolUsers, schoolVisits, schoolLogs] = await Promise.all([
        api<User[]>(`/schools/${schoolId}/users`),
        api<Visit[]>(`/schools/${schoolId}/visits`),
        api<ActivityLog[]>(`/schools/${schoolId}/activity-logs`),
      ])
      setUsers(schoolUsers)
      setVisits(schoolVisits)
      setLogs(schoolLogs)
      setMessage(`Loaded dashboard for ${schoolUsers.length} user(s), ${schoolVisits.length} visit(s)`)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function createSchool(event: FormEvent) {
    event.preventDefault()
    try {
      await api('/system-admin/schools', {
        method: 'POST',
        body: JSON.stringify({
          name: schoolName,
          schoolAdminName,
          schoolAdminEmail,
          schoolAdminPhone,
        }),
      })
      setSchoolName('')
      setSchoolAdminName('')
      setSchoolAdminEmail('')
      setSchoolAdminPhone('')
      await loadSchools()
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function createSchoolUser(event: FormEvent) {
    event.preventDefault()
    if (!selectedSchoolId) return
    try {
      await api(`/schools/${selectedSchoolId}/users`, {
        method: 'POST',
        body: JSON.stringify({
          role: newUserRole,
          name: newUserName,
          email: newUserEmail,
          phone: newUserPhone,
          twoFactorEnabled: newUser2Fa,
        }),
      })
      setNewUserName('')
      setNewUserEmail('')
      setNewUserPhone('')
      setNewUser2Fa(false)
      await loadSchoolData(selectedSchoolId)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function submitWalkIn(event: FormEvent) {
    event.preventDefault()
    if (!selectedSchoolId) return
    try {
      await api('/visitors/walkin-checkin', {
        method: 'POST',
        body: JSON.stringify({
          schoolId: selectedSchoolId,
          fullName: walkInName,
          contactPhoneNumber: walkInPhone,
          vehicleLicensePlate: walkInPlate,
          purposeOfVisit: walkInPurpose,
        }),
      })
      setWalkInName('')
      setWalkInPhone('')
      setWalkInPlate('')
      setWalkInPurpose('')
      await loadSchoolData(selectedSchoolId)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function submitQrCheckIn(event: FormEvent) {
    event.preventDefault()
    try {
      await api('/visits/qr-checkin', {
        method: 'POST',
        body: JSON.stringify({ qrToken }),
      })
      setQrToken('')
      if (selectedSchoolId) await loadSchoolData(selectedSchoolId)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function submitCheckout(event: FormEvent) {
    event.preventDefault()
    try {
      await api('/visits/badge-checkout', {
        method: 'POST',
        body: JSON.stringify({ badgeCode }),
      })
      setBadgeCode('')
      if (selectedSchoolId) await loadSchoolData(selectedSchoolId)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  async function submitPreRegistration(event: FormEvent) {
    event.preventDefault()
    if (!selectedSchoolId) return
    try {
      await api('/visitors/pre-register', {
        method: 'POST',
        body: JSON.stringify({
          schoolId: selectedSchoolId,
          fullName: preRegName,
          phone: preRegPhone,
          vehicleLicensePlate: preRegPlate,
          purposeOfVisit: preRegPurpose,
          hostTeacherName: preRegHostTeacher,
        }),
      })
      setPreRegName('')
      setPreRegPhone('')
      setPreRegPlate('')
      setPreRegPurpose('')
      setPreRegHostTeacher('')
      if (selectedSchoolId) await loadSchoolData(selectedSchoolId)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  return (
    <main>
      <h1>School Visitor Management System</h1>
      <p className="status">{message}</p>

      <section className="toolbar">
        <button onClick={loadSchools}>Load Schools</button>
        <select value={selectedSchoolId} onChange={(e) => setSelectedSchoolId(e.target.value)}>
          <option value="">Select school</option>
          {schools.map((school) => (
            <option value={school.id} key={school.id}>
              {school.name}
            </option>
          ))}
        </select>
        <button disabled={!selectedSchoolId} onClick={() => loadSchoolData(selectedSchoolId)}>
          Refresh School Dashboard
        </button>
      </section>

      <section className="roles">
        {roles.map((role) => (
          <button
            key={role}
            className={selectedRole === role ? 'active' : ''}
            onClick={() => setSelectedRole(role)}
          >
            {role}
          </button>
        ))}
      </section>

      <h2>{selectedSchoolName}</h2>

      {selectedRole === 'SystemAdmin' && (
        <section className="card">
          <h3>Create School + School Admin</h3>
          <form onSubmit={createSchool}>
            <input required placeholder="School Name" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} />
            <input required placeholder="Admin Name" value={schoolAdminName} onChange={(e) => setSchoolAdminName(e.target.value)} />
            <input required placeholder="Admin Email" value={schoolAdminEmail} onChange={(e) => setSchoolAdminEmail(e.target.value)} />
            <input required placeholder="Admin Phone" value={schoolAdminPhone} onChange={(e) => setSchoolAdminPhone(e.target.value)} />
            <button type="submit">Create School</button>
          </form>
        </section>
      )}

      {selectedRole === 'SchoolAdmin' && (
        <section className="card">
          <h3>Add Guard / Teacher</h3>
          <form onSubmit={createSchoolUser}>
            <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as 'Guard' | 'Teacher')}>
              <option value="Guard">Guard</option>
              <option value="Teacher">Teacher</option>
            </select>
            <input required placeholder="Full Name" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} />
            <input required placeholder="Email" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} />
            <input required placeholder="Phone" value={newUserPhone} onChange={(e) => setNewUserPhone(e.target.value)} />
            <label>
              <input type="checkbox" checked={newUser2Fa} onChange={(e) => setNewUser2Fa(e.target.checked)} />
              Enable 2FA
            </label>
            <button disabled={!selectedSchoolId} type="submit">
              Add User
            </button>
          </form>
        </section>
      )}

      {selectedRole === 'Guard' && (
        <>
          <section className="card">
            <h3>Walk-in Registration</h3>
            <form onSubmit={submitWalkIn}>
              <input required placeholder="Visitor Full Name" value={walkInName} onChange={(e) => setWalkInName(e.target.value)} />
              <input required placeholder="Contact Phone Number" value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} />
              <input required placeholder="Vehicle License Plate" value={walkInPlate} onChange={(e) => setWalkInPlate(e.target.value)} />
              <input required placeholder="Purpose of Visit" value={walkInPurpose} onChange={(e) => setWalkInPurpose(e.target.value)} />
              <button disabled={!selectedSchoolId} type="submit">
                Check In Walk-in
              </button>
            </form>
          </section>

          <section className="card">
            <h3>Scan Pre-Registered QR</h3>
            <form onSubmit={submitQrCheckIn}>
              <input required placeholder="QR Token" value={qrToken} onChange={(e) => setQrToken(e.target.value)} />
              <button type="submit">Check In with QR</button>
            </form>
          </section>

          <section className="card">
            <h3>Scan Departing Badge</h3>
            <form onSubmit={submitCheckout}>
              <input required placeholder="Badge Code" value={badgeCode} onChange={(e) => setBadgeCode(e.target.value)} />
              <button type="submit">Check Out</button>
            </form>
          </section>
        </>
      )}

      {selectedRole === 'Teacher' && (
        <section className="card">
          <h3>Pre-Register Visitor / Contractor</h3>
          <form onSubmit={submitPreRegistration}>
            <input required placeholder="Visitor Full Name" value={preRegName} onChange={(e) => setPreRegName(e.target.value)} />
            <input required placeholder="Contact Phone Number" value={preRegPhone} onChange={(e) => setPreRegPhone(e.target.value)} />
            <input required placeholder="Vehicle License Plate" value={preRegPlate} onChange={(e) => setPreRegPlate(e.target.value)} />
            <input required placeholder="Purpose of Visit" value={preRegPurpose} onChange={(e) => setPreRegPurpose(e.target.value)} />
            <input required placeholder="Host Teacher Name" value={preRegHostTeacher} onChange={(e) => setPreRegHostTeacher(e.target.value)} />
            <button disabled={!selectedSchoolId} type="submit">
              Generate QR
            </button>
          </form>
        </section>
      )}

      <section className="grid">
        <article className="card">
          <h3>Users</h3>
          <ul>
            {users.map((user) => (
              <li key={user.id}>
                {user.name} ({user.role}) - 2FA: {user.twoFactorEnabled ? 'Yes' : 'No'}
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h3>Visits</h3>
          <ul>
            {visits.map((visit) => (
              <li key={visit.id}>
                {visit.visitType} - {visit.purpose} - {visit.status} - Badge {visit.badgeCode}
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h3>Activity Logs</h3>
          <ul>
            {logs.map((log) => (
              <li key={log.id}>
                {new Date(log.timestamp).toLocaleString()} - {log.action} - {log.details}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  )
}

export default App
