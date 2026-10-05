import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  ShieldAlert,
  Bell,
  LogOut,
  Building2,
  Lock,
  UserCheck,
  ChevronDown,
  X,
  AlertTriangle,
  Smartphone,
  KeyRound,
} from 'lucide-react';

interface HeaderProps {
  onOpenLockdownAuthModal?: () => void;
  activeModuleTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({ onOpenLockdownAuthModal, activeModuleTitle }) => {
  const { user, logout } = useAuth();
  const { connected, lockdown, notifications, dismissNotification } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  if (!user) return null;

  const isPlatformRole = ['SuperSystemAdmin', 'PlatformAdmin', 'Finance', 'CustomerSupport'].includes(user.role);
  const canAuthorizeLockdown = ['SuperSchoolAdmin', 'SchoolAdmin', 'SuperSystemAdmin'].includes(user.role);

  return (
    <header className="bg-[#0d0d0d] text-gray-200 border-b border-gray-800 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Tenant Context */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 flex items-center justify-center font-black tracking-wider text-white shadow-inner border border-indigo-500/30">
              KV
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight text-white">KROG VAMS</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                  {isPlatformRole ? 'Platform Engine' : 'Institution Engine'}
                </span>
                {connected && (
                  <span className="flex h-2 w-2 relative" title="Real-time WebSocket Connected">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-400 flex items-center space-x-2">
                {user.institution_name ? (
                  <span className="flex items-center">
                    <Building2 className="w-3 h-3 mr-1 text-gray-400" />
                    {user.institution_name}
                    {user.institution_tier && (
                      <span className="ml-1 text-[10px] text-amber-400 font-medium">({user.institution_tier})</span>
                    )}
                  </span>
                ) : (
                  <span className="text-gray-400">Global Control Plane</span>
                )}
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {/* Lockdown Indicator / Trigger for Admins */}
            {lockdown?.is_active ? (
              <div className="flex items-center px-3 py-1.5 rounded-lg bg-red-950/80 border border-red-600 text-red-200 text-xs font-semibold animate-pulse">
                <ShieldAlert className="w-4 h-4 mr-1.5 text-red-400" />
                CAMPUS LOCKDOWN ACTIVE
              </div>
            ) : (
              canAuthorizeLockdown && (
                <button
                  onClick={onOpenLockdownAuthModal}
                  className="hidden md:flex items-center px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 text-red-300 text-xs font-semibold transition cursor-pointer"
                  title="Initiate emergency security lockdown"
                >
                  <Lock className="w-3.5 h-3.5 mr-1.5 text-red-400" />
                  Lockdown Control
                </button>
              )
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-[#1a1a1a] transition relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-[#0d0d0d]" />
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#111111] border border-gray-800 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="p-3 bg-[#161616] border-b border-gray-800 flex items-center justify-between">
                    <span className="font-semibold text-sm text-gray-200 flex items-center">
                      <Bell className="w-4 h-4 mr-2 text-indigo-400" />
                      Real-time Feed ({notifications.length})
                    </span>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-gray-400 hover:text-gray-200 text-xs"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-800">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-gray-400">
                        No new real-time alerts. All gates and reception queues normal.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-3 hover:bg-[#1a1a1a] transition flex items-start justify-between">
                          <div>
                            <div className="text-xs font-semibold text-gray-200 flex items-center">
                              {n.type === 'alert' && <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-red-400" />}
                              {n.title}
                            </div>
                            <div className="text-xs text-gray-300 mt-0.5">{n.message}</div>
                            <div className="text-[10px] text-gray-500 mt-1">{n.timestamp}</div>
                          </div>
                          <button
                            onClick={() => dismissNotification(n.id)}
                            className="text-gray-500 hover:text-gray-300 p-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile & Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-[#1a1a1a] transition cursor-pointer"
              >
                <img
                  src={user.profile_photo_url}
                  alt={user.full_name}
                  className="w-8 h-8 rounded-full object-cover border border-gray-700"
                />
                <div className="text-left hidden lg:block">
                  <div className="text-xs font-semibold text-gray-200 leading-tight">{user.full_name}</div>
                  <div className="text-[10px] text-indigo-400 font-medium leading-tight flex items-center">
                    <span>{user.role}</span>
                    {user.sub_role && <span className="text-gray-400 ml-1">· {user.sub_role}</span>}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-[#111111] border border-gray-800 rounded-xl shadow-2xl z-50 p-2">
                  <div className="p-2 border-b border-gray-800">
                    <div className="text-xs font-semibold text-white">{user.full_name}</div>
                    <div className="text-xs text-gray-400">{user.email}</div>
                    <div className="mt-1 flex items-center text-[10px] text-emerald-400">
                      <KeyRound className="w-3 h-3 mr-1" />
                      MFA Verified ({user.mfa_method})
                    </div>
                  </div>
                  <div className="py-1 text-xs text-gray-300">
                    <div className="px-2 py-1.5 flex justify-between text-[11px] text-gray-400">
                      <span>Govt ID (Encrypted):</span>
                      <span className="font-mono text-gray-300">{user.govt_id_masked}</span>
                    </div>
                    {user.employee_id && (
                      <div className="px-2 py-1 flex justify-between text-[11px] text-gray-400">
                        <span>Staff ID:</span>
                        <span className="font-mono text-gray-300">{user.employee_id}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      logout();
                    }}
                    className="w-full mt-1 flex items-center px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/40 rounded-lg transition"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out (Revoke Session)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
