import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  Smartphone,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Users,
  Building2,
  HelpCircle,
} from 'lucide-react';

interface DemoPersona {
  label: string;
  role: string;
  subRole?: string;
  email: string;
  engine: 'System Owner' | 'Institution';
  icon: string;
}

const DEMO_PERSONAS: DemoPersona[] = [
  // System Owner Engine
  {
    label: 'Super System Admin',
    role: 'SuperSystemAdmin',
    email: 'superadmin@krogvams.com',
    engine: 'System Owner',
    icon: '👑',
  },
  {
    label: 'Platform Admin',
    role: 'PlatformAdmin',
    email: 'platform@krogvams.com',
    engine: 'System Owner',
    icon: '🛡️',
  },
  {
    label: 'Finance Lead',
    role: 'Finance',
    email: 'finance@krogvams.com',
    engine: 'System Owner',
    icon: '💳',
  },
  {
    label: 'Customer Support',
    role: 'CustomerSupport',
    email: 'support@krogvams.com',
    engine: 'System Owner',
    icon: '🎧',
  },

  // Institution Engine
  {
    label: 'Super School Admin',
    role: 'SuperSchoolAdmin',
    subRole: 'Principal',
    email: 'principal@stjude.edu',
    engine: 'Institution',
    icon: '🏫',
  },
  {
    label: 'School Admin',
    role: 'SchoolAdmin',
    subRole: 'Operations',
    email: 'admin@stjude.edu',
    engine: 'Institution',
    icon: '📋',
  },
  {
    label: 'Receptionist',
    role: 'Receptionist',
    subRole: 'Front Gate',
    email: 'reception@stjude.edu',
    engine: 'Institution',
    icon: '🛎️',
  },
  {
    label: 'Guard (Check-in Officer)',
    role: 'Guard',
    subRole: 'Check-in Officer',
    email: 'guard@stjude.edu',
    engine: 'Institution',
    icon: '👮',
  },
  {
    label: 'Teacher (On-duty)',
    role: 'Teacher',
    subRole: 'On-duty Class 4',
    email: 'teacher@stjude.edu',
    engine: 'Institution',
    icon: '👩‍🏫',
  },
  {
    label: 'Parent (Leo & Maya Vance)',
    role: 'Parent',
    subRole: 'Guardian',
    email: 'parent@stjude.edu',
    engine: 'Institution',
    icon: '👨‍👩‍👧',
  },
];

export const LoginForm: React.FC = () => {
  const { loginStep1, verifyMFA, resendOTP, requestPasswordReset, confirmPasswordReset } = useAuth();

  // State
  const [step, setStep] = useState<'credentials' | 'mfa' | 'forgot_password'>('credentials');
  const [email, setEmail] = useState('principal@stjude.edu');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // MFA Challenge State
  const [challengeId, setChallengeId] = useState('');
  const [mfaMethod, setMfaMethod] = useState<'SMS' | 'EMAIL' | 'TOTP'>('EMAIL');
  const [destinationHint, setDestinationHint] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [simulatedOtp, setSimulatedOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Reset Password State
  const [resetEmail, setResetEmail] = useState('');
  const [resetChallengeId, setResetChallengeId] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');

  // Handle countdown for resend
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await loginStep1(email, password);
      setChallengeId(res.challenge_id);
      setMfaMethod(res.mfa_method || 'EMAIL');
      setDestinationHint(res.destination_hint || email);
      setSimulatedOtp(res.simulated_otp || null);
      // Auto pre-fill the OTP in demo for smooth instant access, while allowing manual typing
      setOtpCode(res.simulated_otp || '');
      setStep('mfa');
      setResendCooldown(30);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleMFASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length < 4) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await verifyMFA(challengeId, otpCode.trim());
      // On success, AuthContext automatically updates user state and triggers redirect
    } catch (err: any) {
      setError(err.message || 'Invalid or expired MFA code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setError(null);
    try {
      const newOtp = await resendOTP(challengeId);
      if (newOtp) {
        setSimulatedOtp(newOtp);
        setOtpCode(newOtp);
      }
      setResendCooldown(30);
    } catch (err: any) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPersona = (p: DemoPersona) => {
    setEmail(p.email);
    setPassword('Password123!');
    setError(null);
    setStep('credentials');
  };

  const handleForgotPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setError('Please provide your registered email.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await requestPasswordReset(resetEmail);
      setResetChallengeId(res.challenge_id);
      setSimulatedOtp(res.simulated_otp);
      setResetOtp(res.simulated_otp || '');
      setResetSuccessMessage('MFA reset challenge generated. Enter OTP and new password.');
    } catch (err: any) {
      setError(err.message || 'Reset request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetOtp || !newPassword) {
      setError('Please enter the verification code and new password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await confirmPasswordReset(resetChallengeId, resetOtp, newPassword);
      setResetSuccessMessage(res.message);
      setTimeout(() => {
        setStep('credentials');
        setPassword(newPassword);
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#0a0a0a] text-gray-200 flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8 overflow-y-auto">
      <div className="w-full max-w-md my-auto">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 shadow-xl shadow-indigo-500/10 text-white font-black text-2xl tracking-tight mb-3 border border-indigo-500/30">
            KV
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">KROG VAMS</h1>
          <p className="mt-1 text-xs text-gray-400 font-medium">
            Unified Centralized Gateway · Mandatory Multi-Factor Authentication
          </p>
        </div>

        <div className="mt-8">
          <div className="bg-[#111111] border border-gray-800 py-8 px-4 shadow-2xl rounded-2xl sm:px-10 relative overflow-hidden">
          {/* Subtle Glow Accent */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800/80 flex items-start space-x-3 text-xs text-red-200">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {resetSuccessMessage && (
            <div className="mb-6 p-4 rounded-xl bg-emerald-950/60 border border-emerald-800/80 flex items-start space-x-3 text-xs text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <span>{resetSuccessMessage}</span>
            </div>
          )}

          {/* STEP 1: CREDENTIALS */}
          {step === 'credentials' && (
            <form onSubmit={handleStep1Submit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Official Email / Username</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-gray-500" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@krogvams.com or staff@stjude.edu"
                    className="block w-full pl-10 pr-4 py-2.5 bg-[#1a1a1a] border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-gray-300">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setStep('forgot_password');
                    }}
                    className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-gray-500" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-4 py-2.5 bg-[#1a1a1a] border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 transition shadow-lg shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <>
                      <span>Next: Mandatory MFA Challenge</span>
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: MANDATORY MFA CHALLENGE */}
          {step === 'mfa' && (
            <form onSubmit={handleMFASubmit} className="space-y-5">
              <div className="text-center pb-1 border-b border-gray-800">
                <div className="w-12 h-12 rounded-2xl bg-[#1a1a1a] border border-indigo-500/40 mx-auto flex items-center justify-center text-indigo-400 mb-2">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white">Multi-Factor Verification</h3>
                <p className="text-xs text-gray-400 mt-1">
                  A 6-digit security code was dispatched via <span className="font-semibold text-gray-200">{mfaMethod}</span> to{' '}
                  <span className="font-mono text-indigo-400">{destinationHint}</span>
                </p>
              </div>

              {simulatedOtp && (
                <div className="p-3 bg-[#161616] border border-gray-800 rounded-xl text-center">
                  <div className="text-[11px] text-gray-400">Live Verification Code Preview:</div>
                  <div className="font-mono font-black text-lg text-emerald-400 tracking-widest mt-0.5">
                    {simulatedOtp}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2 text-center">
                  Enter 6-Digit Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  autoFocus
                  className="block w-full py-3 px-4 bg-[#1a1a1a] border-2 border-gray-700 focus:border-indigo-500 rounded-xl text-2xl font-mono text-center tracking-[0.5em] text-white focus:outline-none transition shadow-inner"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-gray-400 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('credentials')}
                  className="hover:text-gray-200 transition cursor-pointer"
                >
                  ← Back to Login
                </button>
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={resendCooldown > 0 || loading}
                  className="text-indigo-400 hover:text-indigo-300 disabled:text-gray-600 transition cursor-pointer"
                >
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading || otpCode.length < 6}
                  className="w-full flex items-center justify-center py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 transition shadow-lg shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <KeyRound className="w-4 h-4 mr-2" />}
                  <span>Verify Code & Access System</span>
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD FLOW */}
          {step === 'forgot_password' && (
            <div className="space-y-4">
              <div className="text-center pb-2 border-b border-gray-800">
                <h3 className="text-base font-bold text-white">MFA-Gated Password Reset</h3>
                <p className="text-xs text-gray-400 mt-1">Requires multi-factor re-verification</p>
              </div>

              {!resetChallengeId ? (
                <form onSubmit={handleForgotPassSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">Registered Email</label>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="block w-full px-3.5 py-2.5 bg-[#1a1a1a] border border-gray-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setStep('credentials')}
                      className="flex-1 py-2 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-700 text-xs font-semibold text-gray-300 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white rounded-xl shadow"
                    >
                      Send MFA Challenge
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">MFA Verification Code</label>
                    <input
                      type="text"
                      required
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      placeholder="6-digit code"
                      className="block w-full px-3.5 py-2 bg-[#1a1a1a] border border-gray-700 rounded-xl text-sm font-mono text-center text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">New Secure Password</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="block w-full px-3.5 py-2 bg-[#1a1a1a] border border-gray-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-xl shadow"
                  >
                    Confirm Reset & Return
                  </button>
                </form>
              )}
            </div>
          )}
          </div>

          {/* 1-CLICK QUICK PERSONA SELECTOR FOR EVALUATION */}
          <div className="mt-6 bg-[#111111] border border-gray-800 rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center">
                <Users className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                Quick Persona Switch (1-Click Test)
              </span>
              <span className="text-[10px] text-gray-500 font-mono">Password: Password123!</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-left">
              {DEMO_PERSONAS.map((p) => (
              <button
                key={p.email}
                type="button"
                onClick={() => handleSelectPersona(p)}
                className={`p-2.5 rounded-xl border transition text-left flex items-center space-x-2.5 cursor-pointer ${
                  email === p.email
                    ? 'bg-[#1a1a1a] border-indigo-500 ring-1 ring-indigo-500'
                    : 'bg-[#161616] hover:bg-[#1a1a1a] border-gray-800 hover:border-gray-700'
                }`}
              >
                <span className="text-base">{p.icon}</span>
                <div className="truncate">
                  <div className="text-xs font-semibold text-gray-200 truncate">{p.label}</div>
                  <div className="text-[10px] text-indigo-400 font-medium truncate">{p.engine}</div>
                </div>
              </button>
            ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
