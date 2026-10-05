import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import { LoginForm } from './components/auth/LoginForm';
import { Header } from './components/common/Header';
import { LockdownOverlay } from './components/common/LockdownOverlay';
import { PlatformEngine } from './components/platform/PlatformEngine';
import { SchoolAdminEngine } from './components/school/SchoolAdminEngine';
import { ReceptionistEngine } from './components/reception/ReceptionistEngine';
import { GuardEngine } from './components/guard/GuardEngine';
import { ParentEngine } from './components/parent/ParentEngine';
import { TeacherEngine } from './components/teacher/TeacherEngine';
import { ShieldAlert, Lock, CheckCircle2 } from 'lucide-react';

function AppContent() {
  const { user, loading } = useAuth();
  const { authorizeLockdown } = useSocket();
  const [showAdminLockdownModal, setShowAdminLockdownModal] = useState(false);
  const [adminMfaCode, setAdminMfaCode] = useState('');
  const [adminLockdownReason, setAdminLockdownReason] = useState('Immediate security perimeter containment');
  const [lockdownActionLoading, setLockdownActionLoading] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 animate-pulse flex items-center justify-center font-black text-xl mb-4">
          KV
        </div>
        <div className="text-sm font-semibold text-slate-300">Initializing KROG VAMS Security Engine...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  const handleAdminLockdownAuthorize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminMfaCode) {
      alert('MFA code is required.');
      return;
    }

    setLockdownActionLoading(true);
    try {
      await authorizeLockdown(adminMfaCode, adminLockdownReason);
      setShowAdminLockdownModal(false);
      setAdminMfaCode('');
    } catch (err: any) {
      alert(err.message || 'Failed to authorize lockdown');
    } finally {
      setLockdownActionLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#0a0a0a] text-gray-200 flex flex-col font-sans antialiased selection:bg-indigo-600 selection:text-white">
      {/* Global Header */}
      <Header onOpenLockdownAuthModal={() => setShowAdminLockdownModal(true)} />

      {/* Real-time Emergency Lockdown Global Overlay */}
      <LockdownOverlay />

      {/* Main Engine Router based on Authenticated Role */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {user.role === 'SystemAdmin' && <PlatformEngine />}

        {user.role === 'SchoolAdmin' && <SchoolAdminEngine />}

        {user.role === 'Guard' && <GuardEngine />}

        {user.role === 'Teacher' && <TeacherEngine />}

        {!['SystemAdmin', 'SchoolAdmin', 'Guard', 'Teacher'].includes(user.role) && (
          <div className="text-center py-12 text-gray-400">
            <p>No dashboard configured for role: {user.role}</p>
          </div>
        )}
      </main>

      {/* Elegant Dark Footer */}
      <footer className="h-11 border-t border-gray-800/80 bg-[#0d0d0d] px-4 sm:px-8 flex items-center justify-between text-[11px] text-gray-400">
        <div className="flex items-center space-x-3">
          <span className="font-semibold text-gray-300">KROG VAMS</span>
          <span className="text-gray-600">·</span>
          <span>Access & Visitor Platform</span>
          <span className="text-gray-600">·</span>
          <span className="text-emerald-400 flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1.5"></span>
            Encrypted Channels Active
          </span>
        </div>
        <div className="hidden sm:flex items-center space-x-4 text-gray-400">
          <span>AES-256 GCM</span>
          <span>·</span>
          <span>Audit Log Traceable</span>
          <span>·</span>
          <span className="text-indigo-400 font-mono">v2.4.0-PROD</span>
        </div>
      </footer>

      {/* Quick Admin Lockdown Modal Triggered from Header */}
      {showAdminLockdownModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-red-600/80 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-red-600/20 border border-red-500/50 rounded-xl">
                <ShieldAlert className="w-6 h-6 text-red-400 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Authorize Campus Lockdown</h3>
                <p className="text-xs text-red-300">Requires Administrator MFA Verification</p>
              </div>
            </div>

            <form onSubmit={handleAdminLockdownAuthorize} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Threat Reason / Directive</label>
                <input
                  type="text"
                  required
                  value={adminLockdownReason}
                  onChange={(e) => setAdminLockdownReason(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1 flex items-center justify-between">
                  <span>Enter Administrator MFA Code</span>
                  <span className="text-[10px] text-indigo-400 font-mono">Demo: 123456</span>
                </label>
                <input
                  type="text"
                  required
                  value={adminMfaCode}
                  onChange={(e) => setAdminMfaCode(e.target.value)}
                  placeholder="6-digit code"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white font-mono text-center tracking-widest text-sm focus:outline-none focus:border-red-500"
                  autoFocus
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdminLockdownModal(false)}
                  className="flex-1 py-2.5 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-700 text-gray-300 rounded-xl font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={lockdownActionLoading}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold shadow-lg shadow-red-600/40 disabled:opacity-50 flex items-center justify-center space-x-1.5 transition cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{lockdownActionLoading ? 'Broadcasting...' : 'Broadcast Lockdown'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppContent />
      </SocketProvider>
    </AuthProvider>
  );
}
