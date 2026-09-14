import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireRoles, AuthenticatedRequest } from '../rbac.js';

export const auditRouter = Router();

/**
 * List Audit Logs
 * System Owner roles see system-wide logs; School Admins see institution logs
 */
auditRouter.get('/', authMiddleware, requireRoles('SuperSystemAdmin', 'PlatformAdmin', 'SuperSchoolAdmin', 'SchoolAdmin'), (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role);
  let logs = db.auditLogs;

  if (!isPlatformUser && req.user!.institutionId) {
    logs = logs.filter((l) => l.institution_id === req.user!.institutionId || l.institution_id === null);
  }

  // Newest first
  const sorted = [...logs].reverse();
  res.json({ logs: sorted });
});
