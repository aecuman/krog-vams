import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { MFAPage } from './pages/MFAPage'
import { Dashboard } from './pages/Dashboard'
import { SystemAdminDashboard } from './pages/SystemAdminDashboard'
import { SchoolAdminDashboard } from './pages/SchoolAdminDashboard'
import { GuardDashboard } from './pages/GuardDashboard'
import { TeacherDashboard } from './pages/TeacherDashboard'
import ActivityLogsPage from './pages/ActivityLogsPage'
import SchoolProfilePage from './pages/SchoolProfilePage'
import UserManagementPage from './pages/UserManagementPage'
import PreRegisteredVisitorsPage from './pages/PreRegisteredVisitorsPage'
import VisitorHistoryPage from './pages/VisitorHistoryPage'
import { RoleBasedRoute } from './components/RoleBasedRoute'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ProtectedLayout } from './components/ProtectedLayout'
import './styles/theme.css'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/mfa" element={<MFAPage />} />
          
          {/* Role-based dashboards */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <Dashboard />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/system-admin"
            element={
              <RoleBasedRoute requiredRole="SystemAdmin">
                <ProtectedLayout>
                  <SystemAdminDashboard />
                </ProtectedLayout>
              </RoleBasedRoute>
            }
          />
          
          <Route
            path="/school-admin"
            element={
              <RoleBasedRoute requiredRole="SchoolAdmin">
                <ProtectedLayout>
                  <SchoolAdminDashboard />
                </ProtectedLayout>
              </RoleBasedRoute>
            }
          />
          
          <Route
            path="/guard"
            element={
              <RoleBasedRoute requiredRole="Guard">
                <ProtectedLayout>
                  <GuardDashboard />
                </ProtectedLayout>
              </RoleBasedRoute>
            }
          />
          
          <Route
            path="/teacher"
            element={
              <RoleBasedRoute requiredRole="Teacher">
                <ProtectedLayout>
                  <TeacherDashboard />
                </ProtectedLayout>
              </RoleBasedRoute>
            }
          />
          
          {/* Additional pages */}
          <Route
            path="/activity-logs"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <ActivityLogsPage />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/school-profile"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <SchoolProfilePage />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/user-management"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <UserManagementPage />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/pre-registered"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <PreRegisteredVisitorsPage />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/visitor-history"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <VisitorHistoryPage />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />
          
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App

// Types for reference (move to separate file if needed)
export type School = {
  id: string
  name: string
}

export type UserRole = 'SystemAdmin' | 'SchoolAdmin' | 'Guard' | 'Teacher'

export type User = {
  id: string
  schoolId: string
  role: UserRole
  name: string
  email: string
  phone: string
  active: boolean
  twoFactorEnabled: boolean
}

export type Visit = {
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

export type ActivityLog = {
  id: string
  action: string
  details: string
  timestamp: string
}
