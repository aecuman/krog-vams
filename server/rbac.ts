import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../src/types.js';
import { verifySessionToken } from './crypto.js';
import { db } from './db.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    institutionId: string | null;
    role: UserRole;
    subRole: string | null;
    sessionId: string;
    full_name: string;
    email: string;
  };
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Extract token from HTTP-only cookie or Authorization header
  let token = req.cookies?.vams_session_token;
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. No session token provided.' });
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }

  const user = db.users.get(payload.userId);
  if (!user || user.status === 'Suspended') {
    return res.status(403).json({ error: 'User account not found or suspended.' });
  }

  req.user = {
    userId: user.id,
    institutionId: user.institution_id,
    role: user.role,
    subRole: user.sub_role,
    sessionId: payload.sessionId,
    full_name: user.full_name,
    email: user.email,
  };

  next();
}

/**
 * Require specific roles
 */
export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthenticated request.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access Denied: Role '${req.user.role}' is not authorized for this resource.`,
      });
    }

    next();
  };
}

/**
 * Enforce tenant isolation by institution_id
 */
export function enforceTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthenticated.' });
  }

  // System Owner roles can access all tenants or target specific ones
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin', 'Finance', 'CustomerSupport'].includes(req.user.role);
  if (isPlatformUser) {
    return next();
  }

  // For institution users, ensure they only access their own institution data
  const requestedInstId = req.params.institutionId || req.body.institution_id || req.query.institution_id;
  if (requestedInstId && requestedInstId !== req.user.institutionId) {
    return res.status(403).json({
      error: 'Tenant Isolation Violation: You cannot access records belonging to another institution.',
    });
  }

  next();
}
