import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireRoles, AuthenticatedRequest } from '../rbac.js';
import { AttendanceRecord } from '../../src/types.js';
import { broadcastToInstitution } from '../socket.js';

export const attendanceRouter = Router();

/**
 * List Attendance Records
 */
attendanceRouter.get('/history', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role);
  let records = db.attendanceRecords;

  if (!isPlatformUser && req.user!.institutionId) {
    records = records.filter((r) => r.institution_id === req.user!.institutionId);
  }

  // Parents only see their children's records
  if (req.user!.role === 'Parent') {
    const parentLinks = Array.from(db.parentStudentLinks.values()).filter((l) => l.parent_id === req.user!.userId);
    const studentIds = parentLinks.map((l) => l.student_id);
    records = records.filter((r) => studentIds.includes(r.student_id));
  }

  // Sort newest first
  const sorted = [...records].reverse();
  res.json({ records: sorted });
});

/**
 * Daily Drop-off (On-duty teacher receives student)
 */
attendanceRouter.post(
  '/drop-off',
  authMiddleware,
  requireRoles('Teacher', 'Guard', 'SchoolAdmin', 'SuperSchoolAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { student_id, verified_person_name, notes } = req.body;
    if (!student_id || !verified_person_name) {
      return res.status(400).json({ error: 'student_id and verified_person_name are required.' });
    }

    const student = db.students.get(student_id);
    if (!student) return res.status(404).json({ error: 'Student not found.' });

    const instId = req.user!.institutionId || student.institution_id;
    const lockdown = db.lockdownStates.get(instId);
    if (lockdown && lockdown.is_active) {
      return res.status(423).json({ error: 'Campus is under EMERGENCY LOCKDOWN. Drop-off operations suspended.' });
    }

    const record: AttendanceRecord = {
      id: 'att-' + Date.now(),
      institution_id: instId,
      student_id: student.id,
      student_name: student.full_name,
      type: 'Drop-Off',
      handled_by_teacher_id: req.user!.userId,
      handled_by_teacher_name: req.user!.full_name,
      verified_person_name: verified_person_name.trim(),
      verified_person_role: 'Parent',
      timestamp: new Date().toISOString(),
      notes: notes?.trim() || 'Received at morning gate arrival',
    };

    db.attendanceRecords.push(record);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'STUDENT_DROP_OFF',
      metadata: { studentId: student.id, studentName: student.full_name, droppedBy: verified_person_name },
      timestamp: new Date().toISOString(),
    });

    broadcastToInstitution(instId, 'attendance_updated', { record });

    res.status(201).json({
      success: true,
      message: `Student '${student.full_name}' checked in safely. Attendance logged.`,
      record,
    });
  }
);

/**
 * Daily Pickup Verification: Cross-checks parent_student_links.authorized_proxies
 */
attendanceRouter.post(
  '/pickup-verify',
  authMiddleware,
  requireRoles('Teacher', 'Guard', 'SchoolAdmin', 'SuperSchoolAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { student_id, person_name, proxy_id, passkey, notes } = req.body;
    if (!student_id || !person_name) {
      return res.status(400).json({ error: 'student_id and person_name are required.' });
    }

    const student = db.students.get(student_id);
    if (!student) return res.status(404).json({ error: 'Student record not found.' });

    const instId = req.user!.institutionId || student.institution_id;
    const lockdown = db.lockdownStates.get(instId);
    if (lockdown && lockdown.is_active) {
      return res.status(423).json({ error: 'Campus is under EMERGENCY LOCKDOWN. Child pickup is strictly suspended.' });
    }

    // Lookup parent links
    const links = Array.from(db.parentStudentLinks.values()).filter((l) => l.student_id === student_id);

    // Cross-check: is person a primary parent?
    const parentMatch = links.some((l) => {
      const parentUser = db.users.get(l.parent_id);
      if (!parentUser) return false;
      return (
        parentUser.full_name.toLowerCase().includes(person_name.trim().toLowerCase()) ||
        person_name.trim().toLowerCase().includes(parentUser.full_name.toLowerCase())
      );
    });

    // Cross-check: is person an authorized proxy?
    let proxyMatch = false;
    let matchingProxyName = '';

    for (const l of links) {
      for (const p of l.authorized_proxies) {
        if (!p.is_active) continue;
        if (
          (proxy_id && p.id === proxy_id) ||
          p.name.toLowerCase().includes(person_name.trim().toLowerCase()) ||
          person_name.trim().toLowerCase().includes(p.name.toLowerCase())
        ) {
          proxyMatch = true;
          matchingProxyName = p.name + ` (${p.relation})`;
          break;
        }
      }
      if (proxyMatch) break;
    }

    const isAuthorized = parentMatch || proxyMatch;

    if (!isAuthorized) {
      db.auditLogs.push({
        id: 'aud-' + Date.now(),
        actor_id: req.user!.userId,
        actor_name: req.user!.full_name,
        actor_role: req.user!.role,
        institution_id: instId,
        event_type: 'PICKUP_VERIFICATION_REJECTED',
        metadata: {
          studentId: student.id,
          attemptedBy: person_name,
          reason: 'Person not listed as primary parent or authorized proxy in database.',
        },
        timestamp: new Date().toISOString(),
      });

      return res.status(403).json({
        success: false,
        authorized: false,
        error: `SECURITY ALERT: '${person_name}' is NOT listed as a parent or authorized pickup proxy for ${student.full_name}. Child CANNOT be released!`,
      });
    }

    // Release authorized
    const record: AttendanceRecord = {
      id: 'att-' + Date.now(),
      institution_id: instId,
      student_id: student.id,
      student_name: student.full_name,
      type: 'Pickup',
      handled_by_teacher_id: req.user!.userId,
      handled_by_teacher_name: req.user!.full_name,
      verified_person_name: matchingProxyName || person_name.trim(),
      verified_person_role: parentMatch ? 'Parent' : 'Proxy',
      timestamp: new Date().toISOString(),
      notes: notes?.trim() || 'Verified against school security records & released safely',
    };

    db.attendanceRecords.push(record);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'STUDENT_PICKUP_VERIFIED',
      metadata: {
        studentId: student.id,
        releasedTo: record.verified_person_name,
        role: record.verified_person_role,
      },
      timestamp: new Date().toISOString(),
    });

    broadcastToInstitution(instId, 'attendance_updated', { record });

    res.json({
      success: true,
      authorized: true,
      message: `Pickup verified! ${student.full_name} released to ${record.verified_person_name}.`,
      record,
    });
  }
);
