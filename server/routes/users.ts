import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireRoles, AuthenticatedRequest } from '../rbac.js';
import { User, Student, ParentStudentLink, AuthorizedProxy, UserRole } from '../../src/types.js';
import { hashPassword, encryptData, decryptData, maskGovtId } from '../crypto.js';

export const usersRouter = Router();

/**
 * List Users (Scoped by caller's role & tenant)
 */
usersRouter.get('/', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin', 'Finance', 'CustomerSupport'].includes(req.user!.role);
  let usersList = Array.from(db.users.values());

  if (!isPlatformUser) {
    usersList = usersList.filter((u) => u.institution_id === req.user!.institutionId);
  }

  // Sanitize users: mask government ID, hide password hashes
  const sanitized = usersList.map((u) => {
    const plainGovt = u.govt_id_encrypted ? decryptData(u.govt_id_encrypted) : '';
    return {
      id: u.id,
      institution_id: u.institution_id,
      role: u.role,
      sub_role: u.sub_role,
      full_name: u.full_name,
      email: u.email,
      phone_number: u.phone_number,
      govt_id_masked: maskGovtId(plainGovt),
      profile_photo_url: u.profile_photo_url,
      mfa_enabled: u.mfa_enabled,
      mfa_method: u.mfa_method,
      status: u.status,
      dob: u.dob,
      employee_id: u.employee_id,
      created_at: u.created_at,
    };
  });

  res.json({ users: sanitized });
});

/**
 * Enrol new user (Employee, Staff, Parent) with KYC validation
 * Workflow 4.2
 */
usersRouter.post(
  '/',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin', 'SuperSchoolAdmin', 'SchoolAdmin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        role,
        sub_role,
        full_name,
        email,
        phone_number,
        govt_id,
        dob,
        employee_id,
        profile_photo_url,
        institution_id,
        mfa_method,
      } = req.body;

      if (!role || !full_name || !email) {
        return res.status(400).json({ error: 'Role, Full Name, and Email are required.' });
      }

      // Tenant scoping
      const isPlatformCaller = ['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role);
      let targetInstitutionId = isPlatformCaller ? institution_id || null : req.user!.institutionId;

      // Platform admins cannot create SuperSystemAdmin or other PlatformAdmin
      if (req.user!.role === 'PlatformAdmin' && ['SuperSystemAdmin', 'PlatformAdmin'].includes(role)) {
        return res.status(403).json({ error: 'Platform Admins cannot enrol Super System Admins or Platform Admins.' });
      }

      // School admins can only enrol staff/parents within their institution
      if (['SuperSchoolAdmin', 'SchoolAdmin'].includes(req.user!.role)) {
        if (['SuperSystemAdmin', 'PlatformAdmin', 'Finance', 'CustomerSupport'].includes(role)) {
          return res.status(403).json({ error: 'School administrators cannot create platform-level users.' });
        }
        targetInstitutionId = req.user!.institutionId;
      }

      // Check existing email
      const existing = Array.from(db.users.values()).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (existing) {
        return res.status(400).json({ error: 'A user with this email address already exists.' });
      }

      // Server-side KYC validation
      if (['Receptionist', 'Guard', 'Teacher', 'SchoolAdmin', 'SuperSchoolAdmin'].includes(role)) {
        if (!employee_id) {
          return res.status(400).json({ error: 'Employee ID is required for staff KYC onboarding.' });
        }
        if (!govt_id) {
          return res.status(400).json({ error: 'Government ID Number is mandatory for employee KYC.' });
        }
      }

      const defaultPassword = 'Password123!';
      const passwordHash = await hashPassword(defaultPassword);
      const encryptedGovtId = encryptData(govt_id || 'NOT-PROVIDED');

      const userId = 'usr-' + Math.random().toString(36).substring(2, 9);
      const newUser: User = {
        id: userId,
        institution_id: targetInstitutionId,
        role: role as UserRole,
        sub_role: sub_role || null,
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        phone_number: phone_number?.trim() || '+1 (555) 000-0000',
        password_hash: passwordHash,
        govt_id_encrypted: encryptedGovtId,
        profile_photo_url:
          profile_photo_url ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: mfa_method || 'EMAIL',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date().toISOString(),
        dob: dob || undefined,
        employee_id: employee_id || undefined,
        must_change_password: true,
      };

      db.users.set(userId, newUser);

      db.auditLogs.push({
        id: 'aud-' + Date.now(),
        actor_id: req.user!.userId,
        actor_name: req.user!.full_name,
        actor_role: req.user!.role,
        institution_id: targetInstitutionId,
        event_type: 'USER_ENROLLED',
        metadata: { userId, role: newUser.role, email: newUser.email, subRole: newUser.sub_role },
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        success: true,
        message: `User '${newUser.full_name}' successfully enrolled as ${newUser.role}.`,
        user: {
          id: newUser.id,
          full_name: newUser.full_name,
          email: newUser.email,
          role: newUser.role,
          sub_role: newUser.sub_role,
          govt_id_masked: maskGovtId(govt_id || ''),
          status: newUser.status,
        },
      });
    } catch (err: any) {
      console.error('Error enrolling user:', err);
      res.status(500).json({ error: 'Failed to enrol user.' });
    }
  }
);

/**
 * Update user status (Active / Suspended)
 */
usersRouter.put(
  '/:id/status',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin', 'SuperSchoolAdmin', 'SchoolAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { status } = req.body;
    const user = db.users.get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    // Ensure non-platform users can only touch their own institution
    if (!['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role)) {
      if (user.institution_id !== req.user!.institutionId) {
        return res.status(403).json({ error: 'Cannot modify users from another institution.' });
      }
    }

    user.status = status;
    db.users.set(user.id, user);

    // Terminate sessions if suspended
    if (status === 'Suspended') {
      Array.from(db.authSessions.values())
        .filter((s) => s.user_id === user.id)
        .forEach((s) => {
          s.is_active = false;
          db.authSessions.set(s.id, s);
        });
    }

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: user.institution_id,
      event_type: `USER_${status.toUpperCase()}`,
      metadata: { targetUserId: user.id, email: user.email },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: `User status changed to ${status}.`, user });
  }
);

/**
 * Assign Sub-Role (e.g. 'On-duty' for Teacher, 'Check-in Officer' for Guard)
 */
usersRouter.put(
  '/:id/sub-role',
  authMiddleware,
  requireRoles('SuperSchoolAdmin', 'SchoolAdmin', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { sub_role } = req.body;
    const user = db.users.get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.sub_role = sub_role;
    db.users.set(user.id, user);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: user.institution_id,
      event_type: 'SUB_ROLE_ASSIGNED',
      metadata: { targetUserId: user.id, newSubRole: sub_role },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: `Sub-role updated to ${sub_role}.`, user });
  }
);

/**
 * Reset password by administrator
 */
usersRouter.post(
  '/:id/reset-password',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin', 'CustomerSupport', 'SuperSchoolAdmin', 'SchoolAdmin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const user = db.users.get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const newTempPassword = 'Password123!';
    user.password_hash = await hashPassword(newTempPassword);
    user.must_change_password = true;
    db.users.set(user.id, user);

    // Invalidate sessions
    Array.from(db.authSessions.values())
      .filter((s) => s.user_id === user.id)
      .forEach((s) => {
        s.is_active = false;
        db.authSessions.set(s.id, s);
      });

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: user.institution_id,
      event_type: 'ADMIN_PASSWORD_RESET',
      metadata: { targetUserId: user.id, targetEmail: user.email },
      timestamp: new Date().toISOString(),
    });

    res.json({
      success: true,
      message: `Password reset to temporary '${newTempPassword}'. User will be prompted to change on next login.`,
    });
  }
);

/**
 * List Students with Linked Parents and Proxies
 */
const handleListStudents = (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role);
  let students = Array.from(db.students.values());

  if (!isPlatformUser && req.user!.institutionId) {
    students = students.filter((s) => s.institution_id === req.user!.institutionId);
  }

  // If caller is Parent, only return their linked students
  if (req.user!.role === 'Parent') {
    const parentLinks = Array.from(db.parentStudentLinks.values()).filter((l) => l.parent_id === req.user!.userId);
    const linkedStudentIds = parentLinks.map((l) => l.student_id);
    students = students.filter((s) => linkedStudentIds.includes(s.id));
  }

  const enriched = students.map((s) => {
    const links = Array.from(db.parentStudentLinks.values()).filter((l) => l.student_id === s.id);
    const parentProfiles = links.map((l) => {
      const pUser = db.users.get(l.parent_id);
      return {
        linkId: l.id,
        parentId: l.parent_id,
        parentName: pUser?.full_name || 'Unknown Parent',
        parentPhone: pUser?.phone_number || 'N/A',
        proxies: l.authorized_proxies,
      };
    });

    const parsedGrade = s.grade || (s.grade_class ? s.grade_class.split(' - ')[0] : 'Grade 1');
    const parsedClass = s.class_room || (s.grade_class && s.grade_class.includes(' - ') ? s.grade_class.split(' - ')[1] : 'Main Room');

    return {
      ...s,
      grade: parsedGrade,
      class_room: parsedClass,
      roll_number: s.roll_number || s.student_id_number || '1',
      parents: parentProfiles,
    };
  });

  res.json({ students: enriched });
};

usersRouter.get('/students', authMiddleware, handleListStudents);
usersRouter.get('/students/list', authMiddleware, handleListStudents);

/**
 * Onboard Student & Link to Parent
 */
usersRouter.post(
  '/students',
  authMiddleware,
  requireRoles('SuperSchoolAdmin', 'SchoolAdmin', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { full_name, student_id_number, grade_class, parent_id, authorized_proxies } = req.body;
    if (!full_name || !student_id_number) {
      return res.status(400).json({ error: 'Student full name and ID number are required.' });
    }

    const instId = req.user!.institutionId || req.body.institution_id || 'inst-st-jude-001';
    const studentId = 'stu-' + Math.random().toString(36).substring(2, 9);
    const newStudent: Student = {
      id: studentId,
      institution_id: instId,
      full_name: full_name.trim(),
      student_id_number: student_id_number.trim(),
      grade_class: grade_class?.trim() || 'Grade 1',
      photo_url: 'https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=150&auto=format&fit=crop&q=80',
    };

    db.students.set(studentId, newStudent);

    if (parent_id) {
      const linkId = 'psl-' + Math.random().toString(36).substring(2, 9);
      db.parentStudentLinks.set(linkId, {
        id: linkId,
        institution_id: instId,
        parent_id,
        student_id: studentId,
        authorized_proxies: authorized_proxies || [],
      });
    }

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'STUDENT_ONBOARDED',
      metadata: { studentId, name: newStudent.full_name },
      timestamp: new Date().toISOString(),
    });

    res.status(201).json({ success: true, student: newStudent });
  }
);

/**
 * Parents update authorized pickup proxies
 */
usersRouter.put(
  '/parents/proxies',
  authMiddleware,
  requireRoles('Parent', 'SuperSchoolAdmin', 'SchoolAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { student_id, authorized_proxies } = req.body;
    const parentId = req.user!.role === 'Parent' ? req.user!.userId : req.body.parent_id;

    if (!student_id || !authorized_proxies) {
      return res.status(400).json({ error: 'student_id and authorized_proxies array are required.' });
    }

    const link = Array.from(db.parentStudentLinks.values()).find(
      (l) => l.parent_id === parentId && l.student_id === student_id
    );

    if (!link) {
      // Create link if not exists
      const newLinkId = 'psl-' + Math.random().toString(36).substring(2, 9);
      const newLink: ParentStudentLink = {
        id: newLinkId,
        institution_id: req.user!.institutionId || 'inst-st-jude-001',
        parent_id: parentId,
        student_id,
        authorized_proxies,
      };
      db.parentStudentLinks.set(newLinkId, newLink);
    } else {
      link.authorized_proxies = authorized_proxies;
      db.parentStudentLinks.set(link.id, link);
    }

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: req.user!.institutionId,
      event_type: 'PICKUP_PROXIES_UPDATED',
      metadata: { student_id, proxyCount: authorized_proxies.length },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Authorized pickup proxies updated successfully.' });
  }
);
