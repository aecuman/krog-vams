import React, { useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, AlertOctagon, CheckCircle2, Lock, KeyRound, Radio } from 'lucide-react';

export const LockdownOverlay: React.FC = () => {
  const { lockdown, cancelLockdown } = useSocket();
  const { user } = useAuth();
  const [showDeescalateModal, setShowDeescalateModal] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!lockdown || !lockdown.is_active) return null;

  const canDeescalate = user && ['SuperSchoolAdmin', 'SchoolAdmin', 'SuperSystemAdmin'].includes(user.role);

  const handleDeescalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode) {
      setError('MFA security verification code is required to lift lockdown.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await cancelLockdown(mfaCode);
      setShowDeescalateModal(false);
      setMfaCode('');
    } catch (err: any) {
      setError(err.message || 'Failed to lift lockdown.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-rose-950/95 backdrop-blur-md flex flex-col justify-between p-6 sm:p-10 text-white animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="flex items-center justify-between border-b border-rose-800/80 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-rose-600 rounded-2xl animate-bounce">
            <AlertOctagon className="w-8 h-8 text-white" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black tracking-wider uppercase text-rose-100 flex items-center gap-2">
              <span>CRITICAL EMERGENCY LOCKDOWN</span>
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </span>
            </div>
            <div className="text-xs sm:text-sm text-rose-300 font-medium mt-0.5">
              All automated gate check-ins, transit passes, and student pickups are strictly suspended.
            </div>
          </div>
        </div>

        {canDeescalate && (
          <button
            onClick={() => setShowDeescalateModal(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-lg transition flex items-center space-x-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>MFA All-Clear / De-escalate</span>
          </button>
        )}
      </div>

      {/* Main Instructions & Threat Reason */}
      <div className="my-auto max-w-4xl mx-auto w-full py-8 space-y-6">
        <div className="bg-rose-900/60 border border-rose-700/80 rounded-2xl p-6 shadow-2xl backdrop-blur-sm">
          <div className="flex items-start space-x-4">
            <ShieldAlert className="w-10 h-10 text-rose-300 shrink-0 mt-1" />
            <div>
              <h3 className="text-lg font-bold text-rose-100">Declared Security Threat / Incident</h3>
              <p className="text-rose-200 mt-1 text-sm leading-relaxed">
                "{lockdown.reason || 'Immediate campus perimeter lockdown active. High-priority threat response initiated.'}"
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-rose-300 font-medium">
                <div>
                  <span className="text-rose-400">Authorized by:</span> {lockdown.authorized_by_admin_name || 'School Administrator'}
                </div>
                <div>
                  <span className="text-rose-400">Timestamp:</span> {lockdown.authorized_at ? new Date(lockdown.authorized_at).toLocaleString() : 'Just now'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Safety Directives Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#111111]/90 border border-rose-800/60 rounded-xl p-4">
            <div className="text-xs font-bold text-rose-300 uppercase tracking-wider mb-1">Gate & Perimeter Guards</div>
            <p className="text-xs text-gray-300 leading-relaxed">
              Lock all physical gates and vehicle barriers immediately. Deny entry and exit to all individuals without exception.
            </p>
          </div>
          <div className="bg-[#111111]/90 border border-rose-800/60 rounded-xl p-4">
            <div className="text-xs font-bold text-rose-300 uppercase tracking-wider mb-1">Classroom Teachers</div>
            <p className="text-xs text-gray-300 leading-relaxed">
              Secure classroom doors, turn off lights, pull window shades, and verify student rosters. Keep students quiet and away from doors.
            </p>
          </div>
          <div className="bg-[#111111]/90 border border-rose-800/60 rounded-xl p-4">
            <div className="text-xs font-bold text-rose-300 uppercase tracking-wider mb-1">Parents & Visitors</div>
            <p className="text-xs text-gray-300 leading-relaxed">
              Do not approach campus perimeters or call main lines to keep emergency channels clear. Updates will be broadcasted.
            </p>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-xs text-rose-300/80 border-t border-rose-800/60 pt-4 flex items-center justify-center space-x-2">
        <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
        <span>KROG VAMS Emergency Broadcast Network · System Active</span>
      </div>

      {/* MFA De-escalation Modal */}
      {showDeescalateModal && (
        <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-emerald-950 border border-emerald-700 rounded-xl text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">Authorize Campus All-Clear</h4>
                <p className="text-xs text-gray-400">Requires administrator MFA security verification</p>
              </div>
            </div>

            {error && (
              <div className="p-3 mb-4 rounded-xl bg-rose-950/60 border border-rose-700 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleDeescalate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5 flex items-center justify-between">
                  <span>Enter Administrator MFA Code</span>
                  <span className="text-[10px] text-indigo-400 font-mono">Demo Code: 123456</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="e.g. 123456"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono tracking-widest text-center"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeescalateModal(false)}
                  className="flex-1 px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Verifying...' : 'Confirm All-Clear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
