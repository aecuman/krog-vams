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
  // System Admin Engine
  {
    label: 'System Admin',
    role: 'SystemAdmin',
    email: 'superadmin@krogvams.com',
    engine: 'System Owner',
    icon: '👑',
  },

  // Institution Engine
  {
    label: 'School Admin',
    role: 'SchoolAdmin',
    email: 'admin@demo.school',
    engine: 'Institution',
    icon: '📋',
  },
  {
    label: 'Guard #1 (With MFA)',
    role: 'Guard',
    email: 'guard1@demo.school',
    engine: 'Institution',
    icon: '👮',
  },
  {
    label: 'Guard #2 (No MFA)',
    role: 'Guard',
    email: 'guard2@demo.school',
    engine: 'Institution',
    icon: '👮',
  },
  {
    label: 'Teacher #1',
    role: 'Teacher',
    email: 'teacher1@demo.school',
    engine: 'Institution',
    icon: '👩‍🏫',
  },
  {
    label: 'Teacher #2',
    role: 'Teacher',
    email: 'teacher2@demo.school',
    engine: 'Institution',
    icon: '👨‍🏫',
  },
];

export const LoginForm: React.FC = () => {
  const { loginStep1, verifyMFA, resendMFA } = useAuth();

  // State
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [email, setEmail] = useState('guard1@demo.school');
  const [password, setPassword] = useState('Password@1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // MFA Session State
  const [sessionId, setSessionId] = useState('');
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [mfaMessage, setMfaMessage] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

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
      setSessionId(res.sessionId);
      setRequiresMfa(res.requiresMfa);
      setMfaMessage(res.message || 'MFA code sent to your email');
      if (!res.requiresMfa) {
        // No MFA required, user logged in directly
        // AuthContext handles redirect
      } else {
        // Show MFA step
        setStep('mfa');
        setResendCooldown(30);
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleMFASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode || mfaCode.trim().length < 5) {
      setError('Please enter the 5-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await verifyMFA(sessionId, mfaCode.trim());
      // On success, AuthContext automatically updates user state and triggers redirect
    } catch (err: any) {
      setError(err.message || 'Invalid or expired MFA code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendMfa = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setError(null);
    try {
      const result = await resendMFA(email);
      setSessionId(result.sessionId);
      setMfaMessage(result.message);
      setResendCooldown(30);
    } catch (err: any) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPersona = (p: DemoPersona) => {
    setEmail(p.email);
    setPassword('Password@1');
    setError(null);
    setStep('credentials');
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

          {/* STEP 1: CREDENTIALS */}
          {step === 'credentials' && (
            <form onSubmit={handleStep1Submit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Email</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-gray-500" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@krogvams.com"
                    className="block w-full pl-10 pr-4 py-2.5 bg-[#1a1a1a] border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Password</label>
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
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: MFA VERIFICATION */}
          {step === 'mfa' && (
            <form onSubmit={handleMFASubmit} className="space-y-5">
              <div className="text-center pb-3 border-b border-gray-800">
                <div className="w-12 h-12 rounded-2xl bg-[#1a1a1a] border border-indigo-500/40 mx-auto flex items-center justify-center text-indigo-400 mb-2">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white">Verification Code</h3>
                <p className="text-xs text-gray-400 mt-2">
                  {mfaMessage}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2 text-center">
                  Enter Code
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="00000"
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
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleResendMfa}
                  disabled={resendCooldown > 0 || loading}
                  className="text-indigo-400 hover:text-indigo-300 disabled:text-gray-600 transition cursor-pointer"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading || mfaCode.length < 5}
                  className="w-full flex items-center justify-center py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 transition shadow-lg shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <KeyRound className="w-4 h-4 mr-2" />}
                  <span>Verify & Continue</span>
                </button>
              </div>
            </form>
          )}
          </div>

          {/* QUICK PERSONA SELECTOR FOR DEMO */}
          <div className="mt-6 bg-[#111111] border border-gray-800 rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center">
                <Users className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                Quick Persona Switch (1-Click Test)
              </span>
              <span className="text-[10px] text-gray-500 font-mono">Password: Password@1</span>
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
