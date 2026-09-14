import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { LockdownState } from '../types';
import { apiFetch } from '../lib/api';

interface RealtimeNotification {
  id: string;
  type: 'info' | 'warning' | 'alert' | 'success';
  title: string;
  message: string;
  timestamp: string;
}

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  lockdown: LockdownState | null;
  notifications: RealtimeNotification[];
  dismissNotification: (id: string) => void;
  triggerLockdownRequest: (reason: string) => Promise<any>;
  authorizeLockdown: (mfaCode: string, reason?: string) => Promise<any>;
  cancelLockdown: (mfaCode: string) => Promise<any>;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [lockdown, setLockdown] = useState<LockdownState | null>(null);
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);

  // Fetch initial lockdown status
  const checkLockdownStatus = async () => {
    if (!token) return;
    try {
      const res = await apiFetch('/api/v1/emergency/lockdown/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok && res.data?.lockdown !== undefined) {
        setLockdown(res.data.lockdown);
      }
    } catch (err) {
      console.error('Failed to fetch lockdown status:', err);
    }
  };

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    checkLockdownStatus();

    const s = io(window.location.origin, {
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      setConnected(true);
      s.emit('join_tenant', {
        institutionId: user.institution_id,
        userId: user.id,
      });
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    // Real-time Event Listeners
    s.on('EMERGENCY_LOCKDOWN', (data) => {
      setLockdown({
        is_active: true,
        institution_id: data.institution_id,
        authorized_by_admin_name: data.authorized_by,
        authorized_at: data.authorized_at,
        reason: data.reason,
      });
      addNotification({
        type: 'alert',
        title: '🚨 EMERGENCY LOCKDOWN ACTIVATED',
        message: data.reason || 'Immediate campus lockdown authorized. Follow protocols.',
      });
    });

    s.on('EMERGENCY_LOCKDOWN_CLEARED', (data) => {
      setLockdown({
        is_active: false,
        institution_id: data.institution_id,
      });
      addNotification({
        type: 'success',
        title: '✅ LOCKDOWN ALL-CLEAR',
        message: 'Normal campus access and visitor operations have been resumed.',
      });
    });

    s.on('lockdown_authorization_required', (data) => {
      addNotification({
        type: 'alert',
        title: '⚠️ GUARD EMERGENCY REQUEST',
        message: `Guard ${data.requestedBy} requested emergency lockdown: "${data.reason}". Authorization required.`,
      });
    });

    s.on('visitor_arrived_at_gate', (data) => {
      addNotification({
        type: 'info',
        title: 'Gate Arrival',
        message: `Visitor ${data.visitor?.visitor_name} has arrived at the gate.`,
      });
    });

    s.on('host_approval_requested', (data) => {
      addNotification({
        type: 'warning',
        title: 'Walk-in Approval Requested',
        message: `${data.visitorName} is requesting a meeting: "${data.purpose}".`,
      });
    });

    s.on('visitor_checked_in_alert', (data) => {
      addNotification({
        type: 'success',
        title: 'Visitor Pass Issued',
        message: `${data.visitor?.visitor_name} checked in (Badge ${data.visitor?.badge_number}). Host notified.`,
      });
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [user]);

  const addNotification = (n: Omit<RealtimeNotification, 'id' | 'timestamp'>) => {
    const newNotif: RealtimeNotification = {
      ...n,
      id: 'notif-' + Date.now() + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toLocaleTimeString(),
    };
    setNotifications((prev) => [newNotif, ...prev.slice(0, 8)]);
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const triggerLockdownRequest = async (reason: string) => {
    if (!token) throw new Error('Unauthenticated');
    const res = await apiFetch('/api/v1/emergency/lockdown/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) throw new Error(res.data?.error || 'Failed to request lockdown');
    return res.data;
  };

  const authorizeLockdown = async (mfaCode: string, reason?: string) => {
    if (!token) throw new Error('Unauthenticated');
    const res = await apiFetch('/api/v1/emergency/lockdown/authorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ mfa_code: mfaCode, reason }),
    });
    if (!res.ok) throw new Error(res.data?.error || 'Failed to authorize lockdown');
    return res.data;
  };

  const cancelLockdown = async (mfaCode: string) => {
    if (!token) throw new Error('Unauthenticated');
    const res = await apiFetch('/api/v1/emergency/lockdown/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ mfa_code: mfaCode }),
    });
    if (!res.ok) throw new Error(res.data?.error || 'Failed to lift lockdown');
    return res.data;
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        lockdown,
        notifications,
        dismissNotification,
        triggerLockdownRequest,
        authorizeLockdown,
        cancelLockdown,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
}
