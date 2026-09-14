import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, MFAMethod } from '../types';
import { apiFetch } from '../lib/api';

interface AuthUser {
  id: string;
  institution_id: string | null;
  institution_name: string | null;
  institution_tier: string | null;
  role: string;
  sub_role: string | null;
  full_name: string;
  email: string;
  phone_number: string;
  govt_id_masked: string;
  profile_photo_url: string;
  mfa_enabled: boolean;
  mfa_method: MFAMethod;
  status: string;
  employee_id?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  token: string | null;
  loginStep1: (email: string, password: string) => Promise<any>;
  verifyMFA: (challengeId: string, otpCode: string) => Promise<boolean>;
  resendOTP: (challengeId: string) => Promise<string | null>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<any>;
  confirmPasswordReset: (challengeId: string, otp: string, newPass: string) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('vams_token'));
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await apiFetch('/api/v1/auth/me', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok && res.data?.user) {
        setUser(res.data.user);
      } else {
        setUser(null);
        setToken(null);
        localStorage.removeItem('vams_token');
      }
    } catch (err) {
      console.error('Error fetching current user:', err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, [token]);

  const loginStep1 = async (email: string, password: string) => {
    const res = await apiFetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, deviceFingerprint: navigator.userAgent }),
    });
    if (!res.ok) {
      throw new Error(res.data?.error || 'Invalid credentials');
    }
    return res.data;
  };

  const verifyMFA = async (challengeId: string, otpCode: string) => {
    const res = await apiFetch('/api/v1/auth/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        challenge_id: challengeId,
        otp_code: otpCode,
        deviceFingerprint: navigator.userAgent,
      }),
    });
    if (!res.ok) {
      throw new Error(res.data?.error || 'MFA verification failed');
    }

    if (res.data.token) {
      setToken(res.data.token);
      localStorage.setItem('vams_token', res.data.token);
      setUser(res.data.user);
      return true;
    }
    return false;
  };

  const resendOTP = async (challengeId: string) => {
    const res = await apiFetch('/api/v1/auth/mfa/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge_id: challengeId }),
    });
    if (!res.ok) {
      throw new Error(res.data?.error || 'Failed to resend code');
    }
    return res.data.simulated_otp || null;
  };

  const logout = async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error(err);
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('vams_token');
  };

  const requestPasswordReset = async (email: string) => {
    const res = await apiFetch('/api/v1/auth/password/reset-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) throw new Error(res.data?.error || 'Reset request failed');
    return res.data;
  };

  const confirmPasswordReset = async (challengeId: string, otp: string, newPass: string) => {
    const res = await apiFetch('/api/v1/auth/password/reset-confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge_id: challengeId, otp_code: otp, new_password: newPass }),
    });
    if (!res.ok) throw new Error(res.data?.error || 'Reset confirm failed');
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        token,
        loginStep1,
        verifyMFA,
        resendOTP,
        logout,
        refreshUser,
        requestPasswordReset,
        confirmPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
