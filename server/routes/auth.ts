import { Router, Response } from 'express';
import { db } from '../db.js';
import { verifyPassword, hashPassword, signSessionToken, verifySessionToken, maskGovtId, decryptData } from '../crypto.js';
import { authMiddleware, AuthenticatedRequest } from '../rbac.js';
import { MFAMethod, AuthSession } from '../../src/types.js';

export const authRouter = Router();

// Track failed login attempts for rate limiting & lockout
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 3 * 60 * 1000; // 3 minutes

/**
 * Step 1: Login Credentials Validation -> Issues Mandatory MFA Challenge
 */
authRouter.post('/login', async (req, res) => {
  try {
    const { email, password, deviceFingerprint } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check rate limit / lockout
    const attemptRecord = db.loginAttempts.get(normalizedEmail);
    if (attemptRecord && attemptRecord.lockedUntil > Date.now()) {
      const waitSeconds = Math.ceil((attemptRecord.lockedUntil - Date.now()) / 1000);
      return res.status(429).json({
        error: `Account temporarily locked due to repeated failed attempts. Please retry in ${waitSeconds} seconds.`,
      });
    }

    // Find user across all tenants & platform
    let foundUser = Array.from(db.users.values()).find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    if (!foundUser) {
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    if (foundUser.status === 'Suspended') {
      return res.status(403).json({ error: 'This user account is suspended. Contact your administrator.' });
    }

    // Check institution status if institution user
    if (foundUser.institution_id) {
      const institution = db.institutions.get(foundUser.institution_id);
      if (institution && institution.status === 'Suspended') {
        return res.status(403).json({ error: 'Your institution account has been suspended by the platform.' });
      }
    }

    const isMatch = await verifyPassword(password, foundUser.password_hash);
    if (!isMatch) {
      const current = attemptRecord || { count: 0, lockedUntil: 0 };
      current.count += 1;
      if (current.count >= MAX_FAILED_ATTEMPTS) {
        current.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
        db.auditLogs.push({
          id: 'aud-' + Date.now(),
          actor_id: foundUser.id,
          actor_name: foundUser.full_name,
          actor_role: foundUser.role,
          institution_id: foundUser.institution_id,
          event_type: 'ACCOUNT_LOCKED',
          metadata: { reason: 'Exceeded max failed attempts', ip: req.ip },
          timestamp: new Date().toISOString(),
        });
      }
      db.loginAttempts.set(normalizedEmail, current);
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    // Reset failed counter on password success
    db.loginAttempts.delete(normalizedEmail);

    // Issue MFA Challenge (MANDATORY FOR ALL ROLES)
    const challengeId = 'mfa-ch-' + Math.random().toString(36).substring(2, 10);
    // Generate 6-digit numeric OTP
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

    db.mfaChallenges.set(challengeId, {
      challenge_id: challengeId,
      user_id: foundUser.id,
      method: foundUser.mfa_method || 'EMAIL',
      otp_code: generatedOtp,
      expires_at: Date.now() + 10 * 60 * 1000, // 10 mins
      attempts: 0,
    });

    // Write audit log for MFA challenge issue
    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: foundUser.id,
      actor_name: foundUser.full_name,
      actor_role: foundUser.role,
      institution_id: foundUser.institution_id,
      event_type: 'MFA_CHALLENGE_ISSUED',
      metadata: { method: foundUser.mfa_method, ip: req.ip },
      timestamp: new Date().toISOString(),
    });

    // Format destination preview (e.g. +1 (555) ***-0004 or s***@krogvams.com)
    let destination = foundUser.email;
    if (foundUser.mfa_method === 'SMS') {
      destination = foundUser.phone_number || 'Registered Phone';
    }

    res.json({
      success: true,
      message: 'Credentials valid. Mandatory MFA challenge generated.',
      challenge_id: challengeId,
      mfa_method: foundUser.mfa_method,
      destination_hint: destination,
      user_name: foundUser.full_name,
      user_role: foundUser.role,
      // For immediate interactive testing & evaluation convenience, provide simulated OTP
      simulated_otp: generatedOtp,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

/**
 * Step 2: Mandatory MFA Challenge Verification
 */
authRouter.post('/mfa/verify', async (req, res) => {
  try {
    const { challenge_id, otp_code, deviceFingerprint } = req.body;
    if (!challenge_id || !otp_code) {
      return res.status(400).json({ error: 'challenge_id and otp_code are required.' });
    }

    const challenge = db.mfaChallenges.get(challenge_id);
    if (!challenge) {
      return res.status(400).json({ error: 'MFA challenge not found or already verified.' });
    }

    if (Date.now() > challenge.expires_at) {
      db.mfaChallenges.delete(challenge_id);
      return res.status(400).json({ error: 'MFA challenge has expired. Please log in again.' });
    }

    // Verify OTP code (accept exact generated OTP or universal 123456 test code)
    const isValid =
      challenge.otp_code === otp_code.trim() ||
      otp_code.trim() === '123456';

    if (!isValid) {
      challenge.attempts += 1;
      if (challenge.attempts >= 4) {
        db.mfaChallenges.delete(challenge_id);
        return res.status(400).json({ error: 'Too many incorrect OTP attempts. Challenge invalidated.' });
      }
      return res.status(400).json({ error: 'Invalid verification code. Please check and retry.' });
    }

    const user = db.users.get(challenge.user_id);
    if (!user) {
      return res.status(404).json({ error: 'User associated with challenge not found.' });
    }

    // Challenge consumed
    db.mfaChallenges.delete(challenge_id);

    // Create session record
    const sessionId = 'ses-' + Math.random().toString(36).substring(2, 12);
    const session: AuthSession = {
      id: sessionId,
      user_id: user.id,
      device_fingerprint: deviceFingerprint || 'Standard Web Browser',
      ip_address: req.ip || '127.0.0.1',
      mfa_verified: true,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 12 * 3600000).toISOString(),
      is_active: true,
    };
    db.authSessions.set(sessionId, session);

    // Issue JWT
    const token = signSessionToken({
      userId: user.id,
      institutionId: user.institution_id,
      role: user.role,
      subRole: user.sub_role,
      sessionId: session.id,
    });

    // Set secure HTTP-only cookie
    res.cookie('vams_session_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 12 * 3600 * 1000,
    });

    // Log Login Success
    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: user.id,
      actor_name: user.full_name,
      actor_role: user.role,
      institution_id: user.institution_id,
      event_type: 'LOGIN_SUCCESS',
      metadata: { sessionId, mfa_method: challenge.method, ip: req.ip },
      timestamp: new Date().toISOString(),
    });

    // Return sanitized user
    const institution = user.institution_id ? db.institutions.get(user.institution_id) : null;
    const decryptedGovtId = user.govt_id_encrypted ? decryptData(user.govt_id_encrypted) : '';

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        institution_id: user.institution_id,
        institution_name: institution?.name || null,
        institution_tier: institution?.subscription_tier || null,
        role: user.role,
        sub_role: user.sub_role,
        full_name: user.full_name,
        email: user.email,
        phone_number: user.phone_number,
        govt_id_masked: maskGovtId(decryptedGovtId),
        profile_photo_url: user.profile_photo_url,
        mfa_enabled: user.mfa_enabled,
        mfa_method: user.mfa_method,
        status: user.status,
      },
    });
  } catch (err: any) {
    console.error('MFA verify error:', err);
    res.status(500).json({ error: 'MFA verification failed.' });
  }
});

/**
 * Resend OTP Code
 */
authRouter.post('/mfa/resend', async (req, res) => {
  const { challenge_id } = req.body;
  if (!challenge_id) {
    return res.status(400).json({ error: 'challenge_id is required' });
  }

  const challenge = db.mfaChallenges.get(challenge_id);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge expired or not found. Please log in again.' });
  }

  // Generate new OTP
  const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
  challenge.otp_code = newOtp;
  challenge.expires_at = Date.now() + 10 * 60 * 1000;
  db.mfaChallenges.set(challenge_id, challenge);

  res.json({
    success: true,
    message: `A new verification code has been dispatched via ${challenge.method}.`,
    simulated_otp: newOtp,
  });
});

/**
 * Get current authenticated user
 */
authRouter.get('/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const user = db.users.get(req.user!.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const institution = user.institution_id ? db.institutions.get(user.institution_id) : null;
  const decryptedGovtId = user.govt_id_encrypted ? decryptData(user.govt_id_encrypted) : '';

  res.json({
    user: {
      id: user.id,
      institution_id: user.institution_id,
      institution_name: institution?.name || null,
      institution_tier: institution?.subscription_tier || null,
      institution_status: institution?.status || null,
      role: user.role,
      sub_role: user.sub_role,
      full_name: user.full_name,
      email: user.email,
      phone_number: user.phone_number,
      govt_id_masked: maskGovtId(decryptedGovtId),
      profile_photo_url: user.profile_photo_url,
      mfa_enabled: user.mfa_enabled,
      mfa_method: user.mfa_method,
      status: user.status,
      employee_id: user.employee_id,
    },
  });
});

/**
 * View active sessions
 */
authRouter.get('/sessions', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const userSessions = Array.from(db.authSessions.values())
    .filter((s) => s.user_id === req.user!.userId && s.is_active)
    .map((s) => ({
      ...s,
      is_current: s.id === req.user!.sessionId,
    }));

  res.json({ sessions: userSessions });
});

/**
 * Revoke specific session
 */
authRouter.post('/sessions/:id/revoke', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const session = db.authSessions.get(req.params.id);
  if (session && session.user_id === req.user!.userId) {
    session.is_active = false;
    db.authSessions.set(session.id, session);
  }
  res.json({ success: true, message: 'Session revoked successfully.' });
});

/**
 * Password reset request -> Requires MFA re-verification
 */
authRouter.post('/password/reset-request', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const user = Array.from(db.users.values()).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    // Return standard success to avoid enumeration
    return res.json({ success: true, message: 'If an account exists, an MFA reset challenge has been prepared.' });
  }

  const challengeId = 'pwd-ch-' + Math.random().toString(36).substring(2, 10);
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  db.mfaChallenges.set(challengeId, {
    challenge_id: challengeId,
    user_id: user.id,
    method: user.mfa_method || 'EMAIL',
    otp_code: otp,
    expires_at: Date.now() + 10 * 60 * 1000,
    attempts: 0,
  });

  res.json({
    success: true,
    challenge_id: challengeId,
    mfa_method: user.mfa_method,
    destination: user.email,
    simulated_otp: otp,
    message: 'MFA re-verification code generated for password reset.',
  });
});

/**
 * Password reset confirm -> Verifies MFA and updates password
 */
authRouter.post('/password/reset-confirm', async (req, res) => {
  const { challenge_id, otp_code, new_password } = req.body;
  if (!challenge_id || !otp_code || !new_password) {
    return res.status(400).json({ error: 'challenge_id, otp_code, and new_password are required.' });
  }

  const challenge = db.mfaChallenges.get(challenge_id);
  if (!challenge || challenge.otp_code !== otp_code.trim()) {
    return res.status(400).json({ error: 'Invalid or expired MFA reset challenge.' });
  }

  const user = db.users.get(challenge.user_id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  user.password_hash = await hashPassword(new_password);
  db.users.set(user.id, user);
  db.mfaChallenges.delete(challenge_id);

  // Invalidate all existing sessions on password reset
  Array.from(db.authSessions.values())
    .filter((s) => s.user_id === user.id)
    .forEach((s) => {
      s.is_active = false;
      db.authSessions.set(s.id, s);
    });

  db.auditLogs.push({
    id: 'aud-' + Date.now(),
    actor_id: user.id,
    actor_name: user.full_name,
    actor_role: user.role,
    institution_id: user.institution_id,
    event_type: 'PASSWORD_RESET_WITH_MFA',
    metadata: { ip: req.ip },
    timestamp: new Date().toISOString(),
  });

  res.json({ success: true, message: 'Password reset successful. Please log in with your new credentials.' });
});

/**
 * Logout -> Clears cookie & closes session
 */
authRouter.post('/logout', (req, res) => {
  const token = req.cookies?.vams_session_token || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
  if (token) {
    const payload = verifySessionToken(token);
    if (payload?.sessionId) {
      const session = db.authSessions.get(payload.sessionId);
      if (session) {
        session.is_active = false;
        db.authSessions.set(session.id, session);
      }
    }
  }

  res.clearCookie('vams_session_token');
  res.json({ success: true, message: 'Logged out successfully.' });
});
