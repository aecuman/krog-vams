import React, { createContext, useContext, useState, useEffect } from 'react';
import * as apiClient from '../lib/api-client';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  schoolId: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  token: string | null;
  sessionId: string | null;
  loginStep1: (email: string, password: string) => Promise<{ sessionId: string; requiresMfa: boolean }>;
  verifyMFA: (sessionId: string, code: string) => Promise<boolean>;
  resendMFA: (email: string) => Promise<{ sessionId: string; message: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => apiClient.getStoredToken());
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const result = await apiClient.getCurrentUser(token);
      if (result.ok && result.data) {
        setUser({
          id: result.data.id,
          email: result.data.email,
          name: result.data.name,
          role: result.data.role,
          schoolId: result.data.schoolId,
        });
      } else {
        setUser(null);
        setToken(null);
        apiClient.logout();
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
    const result = await apiClient.login(email, password);
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'Login failed');
    }

    // If no MFA required, directly store token and fetch user profile
    if (!result.data.requiresMfa && result.data.accessToken) {
      const token = result.data.accessToken;
      apiClient.setStoredToken(token);
      setToken(token);
      
      // Fetch user profile
      const userResult = await apiClient.getCurrentUser(token);
      if (userResult.ok && userResult.data) {
        setUser({
          id: userResult.data.id,
          email: userResult.data.email,
          name: userResult.data.name,
          role: userResult.data.role,
          schoolId: userResult.data.schoolId,
        });
      }
    } else {
      // MFA required
      setSessionId(result.data.sessionId || '');
    }

    return result.data;
  };

  const verifyMFA = async (sessionId: string, code: string) => {
    const result = await apiClient.verifyMfa(sessionId, code);
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'MFA verification failed');
    }

    const token = result.data.accessToken;
    apiClient.setStoredToken(token);
    setToken(token);

    // Fetch user profile after successful MFA
    const userResult = await apiClient.getCurrentUser(token);
    if (userResult.ok && userResult.data) {
      setUser({
        id: userResult.data.id,
        email: userResult.data.email,
        name: userResult.data.name,
        role: userResult.data.role,
        schoolId: userResult.data.schoolId,
      });
    }

    setSessionId(null);
    return true;
  };

  const resendMFA = async (email: string) => {
    const result = await apiClient.resendMfa(email);
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'Failed to resend MFA code');
    }
    setSessionId(result.data.sessionId);
    return result.data;
  };

  const logout = () => {
    apiClient.logout();
    setUser(null);
    setToken(null);
    setSessionId(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        token,
        sessionId,
        loginStep1,
        verifyMFA,
        resendMFA,
        logout,
        refreshUser,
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
