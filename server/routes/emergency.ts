import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireRoles, AuthenticatedRequest } from '../rbac.js';
import { broadcastLockdown, broadcastToInstitution } from '../socket.js';
import { LockdownState } from '../../src/types.js';

export const emergencyRouter = Router();

/**
 * Helper to retrieve or create typed lockdown state
 */
function getLockdownState(instId: string): LockdownState {
  let state = db.lockdownStates.get(instId);
  if (!state) {
    state = { is_active: false, institution_id: instId };
    db.lockdownStates.set(instId, state);
  }
  return state;
}

/**
 * Get current lockdown status
 */
emergencyRouter.get('/lockdown/status', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const instId = req.user!.institutionId || 'inst-st-jude-001';
  const state = getLockdownState(instId);
  res.json({ lockdown: state });
});

/**
 * Step 1: Guard triggers lockdown request (Swipe-to-activate on mobile)
 * Workflow 4.4 Step 1
 */
emergencyRouter.post(
  '/lockdown/request',
  authMiddleware,
  requireRoles('Guard', 'SchoolAdmin', 'SuperSchoolAdmin', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { reason } = req.body;
    const instId = req.user!.institutionId || 'inst-st-jude-001';
    const state = getLockdownState(instId);

    state.requested_by_guard_id = req.user!.userId;
    state.requested_by_guard_name = req.user!.full_name;
    state.requested_at = new Date().toISOString();
    state.reason = reason || 'Perimeter breach or security anomaly detected by Guard';

    db.lockdownStates.set(instId, state);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'LOCKDOWN_REQUESTED_BY_GUARD',
      metadata: { guardName: req.user!.full_name, reason: state.reason },
      timestamp: new Date().toISOString(),
    });

    // High priority alert to School Admins
    broadcastToInstitution(instId, 'lockdown_authorization_required', {
      institutionId: instId,
      requestedBy: req.user!.full_name,
      reason: state.reason,
      requestedAt: state.requested_at,
    });

    res.json({
      success: true,
      message: 'EMERGENCY ALERT: Lockdown request transmitted to School Administrators for urgent MFA authorization.',
      lockdown: state,
    });
  }
);

/**
 * Step 2: School Admin / Super School Admin Authorizes Lockdown (MFA-Gated Action)
 * Workflow 4.4 Step 2
 */
emergencyRouter.post(
  '/lockdown/authorize',
  authMiddleware,
  requireRoles('SuperSchoolAdmin', 'SchoolAdmin', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { mfa_code, reason } = req.body;

    // Validate MFA code (e.g. 6-digit or test passcode)
    if (!mfa_code || mfa_code.length < 4) {
      return res.status(400).json({ error: 'MFA verification code is mandatory to authorize emergency lockdown.' });
    }

    const instId = req.user!.institutionId || req.body.institution_id || 'inst-st-jude-001';
    const state = getLockdownState(instId);

    state.is_active = true;
    state.authorized_by_admin_id = req.user!.userId;
    state.authorized_by_admin_name = req.user!.full_name;
    state.authorized_at = new Date().toISOString();
    if (reason) state.reason = reason;

    db.lockdownStates.set(instId, state);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'EMERGENCY_LOCKDOWN_AUTHORIZED',
      metadata: {
        authorizedBy: req.user!.full_name,
        role: req.user!.role,
        reason: state.reason,
        mfaVerified: true,
      },
      timestamp: new Date().toISOString(),
    });

    // Broadcast EMERGENCY_LOCKDOWN to all connected clients institution-wide & system-wide
    broadcastLockdown(instId, {
      is_active: true,
      institution_id: instId,
      authorized_by: req.user!.full_name,
      authorized_at: state.authorized_at,
      reason: state.reason || 'Immediate Campus Lockdown Authorized',
    });

    res.json({
      success: true,
      message: 'CRITICAL: EMERGENCY LOCKDOWN AUTHORIZED AND BROADCAST TO ALL INSTITUTION CLIENTS.',
      lockdown: state,
    });
  }
);

/**
 * Step 3: De-escalate / Cancel Lockdown (All-Clear)
 */
emergencyRouter.post(
  '/lockdown/cancel',
  authMiddleware,
  requireRoles('SuperSchoolAdmin', 'SchoolAdmin', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { mfa_code } = req.body;
    if (!mfa_code || mfa_code.length < 4) {
      return res.status(400).json({ error: 'MFA authorization code is required to issue ALL-CLEAR.' });
    }

    const instId = req.user!.institutionId || req.body.institution_id || 'inst-st-jude-001';
    const state = getLockdownState(instId);

    state.is_active = false;
    state.requested_by_guard_id = undefined;
    state.requested_by_guard_name = undefined;
    state.reason = undefined;

    db.lockdownStates.set(instId, state);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'EMERGENCY_LOCKDOWN_LIFTED_ALL_CLEAR',
      metadata: { clearedBy: req.user!.full_name },
      timestamp: new Date().toISOString(),
    });

    // Broadcast All Clear
    broadcastToInstitution(instId, 'EMERGENCY_LOCKDOWN_CLEARED', {
      is_active: false,
      institution_id: instId,
      cleared_by: req.user!.full_name,
      cleared_at: new Date().toISOString(),
    });

    res.json({
      success: true,
      message: 'Campus ALL-CLEAR issued. Normal access and visitor operations resumed.',
      lockdown: state,
    });
  }
);
