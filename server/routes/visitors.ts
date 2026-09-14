import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireRoles, AuthenticatedRequest } from '../rbac.js';
import { Visitor, VisitLog, VisitorType, VisitorStatus } from '../../src/types.js';
import { broadcastToInstitution, broadcastToUser } from '../socket.js';

export const visitorsRouter = Router();

/**
 * List visitors
 */
visitorsRouter.get('/', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role);
  let visitors = Array.from(db.visitors.values());

  if (!isPlatformUser && req.user!.institutionId) {
    visitors = visitors.filter((v) => v.institution_id === req.user!.institutionId);
  }

  // If caller is Teacher/Host, filter or prioritize their hosted visitors
  if (req.user!.role === 'Teacher') {
    // Teachers see all school visitors or can filter by their host_id
  }

  // If caller is Parent, see their own booked visits
  if (req.user!.role === 'Parent') {
    visitors = visitors.filter((v) => v.visitor_email === req.user!.email || v.visitor_phone === req.user!.email);
  }

  // Sort descending by created_at
  visitors.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  res.json({ visitors });
});

/**
 * Lookup visitor by QR passkey (used by Guard / Receptionist live scanner)
 */
visitorsRouter.get('/qr/:qr_passkey', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const visitor = Array.from(db.visitors.values()).find(
    (v) => v.qr_passkey.toUpperCase() === req.params.qr_passkey.trim().toUpperCase()
  );

  if (!visitor) {
    return res.status(404).json({ error: 'Visitor passkey not recognized or invalid.' });
  }

  // Check tenant
  if (!['SuperSystemAdmin', 'PlatformAdmin'].includes(req.user!.role)) {
    if (visitor.institution_id !== req.user!.institutionId) {
      return res.status(403).json({ error: 'Passkey belongs to another institution.' });
    }
  }

  const hostUser = db.users.get(visitor.host_id);
  res.json({
    visitor: {
      ...visitor,
      host_name: hostUser?.full_name || visitor.host_name || 'Staff Member',
    },
  });
});

/**
 * Workflow 4.3 Flow 1 & 3: Pre-register / Schedule Visit & Generate QR Passkey
 */
visitorsRouter.post(
  '/schedule',
  authMiddleware,
  requireRoles('SuperSchoolAdmin', 'SchoolAdmin', 'Teacher', 'Parent', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        visitor_name,
        visitor_phone,
        phone_number,
        visitor_email,
        visitor_type,
        host_id,
        host_user_id,
        purpose,
        expected_arrival,
        vehicle_plate,
        items_on_hand,
      } = req.body;

      const targetHostId = host_id || host_user_id || 'usr-teacher-001';
      const targetPhone = visitor_phone || phone_number || '+1 (555) 000-0000';

      if (!visitor_name || !purpose) {
        return res.status(400).json({ error: 'Visitor Name and Purpose are required.' });
      }

      const instId = req.user!.institutionId || req.body.institution_id || 'inst-st-jude-001';
      const hostUser = db.users.get(targetHostId);

      // Check if lockdown is active
      const lockdown = db.lockdownStates.get(instId);
      if (lockdown && lockdown.is_active) {
        return res.status(423).json({ error: 'Campus is under EMERGENCY LOCKDOWN. All visitor registration is suspended.' });
      }

      const visitorId = 'vis-' + Math.random().toString(36).substring(2, 9);
      // Generate clean memorable QR code string
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const prefix = visitor_type === 'Vendor' ? 'QR-VEND-' : visitor_type === 'Parent' ? 'QR-SCHED-' : 'QR-VIS-';
      const qrPasskey = prefix + visitor_name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) + '-' + randomSuffix;

      const newVisitor: Visitor = {
        id: visitorId,
        institution_id: instId,
        visitor_name: visitor_name.trim(),
        visitor_phone: targetPhone.trim(),
        visitor_email: visitor_email?.trim() || (req.user!.role === 'Parent' ? req.user!.email : undefined),
        visitor_type: (visitor_type as VisitorType) || 'Parent',
        host_id: targetHostId,
        host_name: hostUser?.full_name || 'Staff Member',
        qr_passkey: qrPasskey,
        vehicle_plate: vehicle_plate?.trim() || null,
        items_on_hand: items_on_hand?.trim() || null,
        status: 'Pre-registered',
        purpose: purpose.trim(),
        expected_arrival: expected_arrival || new Date().toISOString(),
        host_approved: true, // pre-scheduled visits are host-approved
        created_at: new Date().toISOString(),
      };

      db.visitors.set(visitorId, newVisitor);

      db.auditLogs.push({
        id: 'aud-' + Date.now(),
        actor_id: req.user!.userId,
        actor_name: req.user!.full_name,
        actor_role: req.user!.role,
        institution_id: instId,
        event_type: 'VISIT_SCHEDULED',
        metadata: { visitorId, qrPasskey, visitorType: newVisitor.visitor_type },
        timestamp: new Date().toISOString(),
      });

      // Broadcast update
      broadcastToInstitution(instId, 'visitor_list_updated', { visitor: newVisitor });
      if (targetHostId) {
        broadcastToUser(targetHostId, 'visit_scheduled_alert', { visitor: newVisitor });
      }

      res.status(201).json({
        success: true,
        message: 'Visit scheduled successfully. QR Access Pass generated.',
        visitor: newVisitor,
      });
    } catch (err: any) {
      console.error('Schedule visit error:', err);
      res.status(500).json({ error: 'Failed to schedule visit.' });
    }
  }
);

/**
 * Workflow 4.3 Flow 4: Unscheduled Walk-in (Zero-Trust) -> Guard issues Transit Pass
 */
visitorsRouter.post(
  '/walk-in',
  authMiddleware,
  requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { visitor_name, visitor_phone, phone_number, visitor_type, host_id, host_user_id, purpose, vehicle_plate, items_on_hand } = req.body;
    const targetHostId = host_id || host_user_id || 'usr-principal-001';
    const targetPhone = visitor_phone || phone_number || '+1 (555) 000-0000';

    if (!visitor_name || !purpose) {
      return res.status(400).json({ error: 'Visitor Name and Purpose are required for walk-in.' });
    }

    const instId = req.user!.institutionId || 'inst-st-jude-001';
    const lockdown = db.lockdownStates.get(instId);
    if (lockdown && lockdown.is_active) {
      return res.status(423).json({ error: 'Campus is under EMERGENCY LOCKDOWN. Walk-ins are forbidden.' });
    }

    const hostUser = db.users.get(host_id);
    const visitorId = 'vis-walk-' + Math.random().toString(36).substring(2, 9);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const qrPasskey = 'QR-WALK-' + visitor_name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) + '-' + randomSuffix;

    const newVisitor: Visitor = {
      id: visitorId,
      institution_id: instId,
      visitor_name: visitor_name.trim(),
      visitor_phone: visitor_phone?.trim() || '+1 (555) 000-0000',
      visitor_type: (visitor_type as VisitorType) || 'Walk-in',
      host_id,
      host_name: hostUser?.full_name || 'Staff Host',
      qr_passkey: qrPasskey,
      vehicle_plate: vehicle_plate?.trim() || null,
      items_on_hand: items_on_hand?.trim() || null,
      status: 'At-Reception', // Sent directly to reception queue
      purpose: purpose.trim(),
      expected_arrival: new Date().toISOString(),
      transit_pass: true,
      host_approved: false, // ZERO-TRUST: Requires host approval
      created_at: new Date().toISOString(),
    };

    db.visitors.set(visitorId, newVisitor);

    // Log gate entry action
    db.visitLogs.push({
      id: 'log-' + Date.now(),
      visitor_id: visitorId,
      action: 'Gate-Check-In',
      action_by: req.user!.userId,
      action_by_name: req.user!.full_name,
      timestamp: new Date().toISOString(),
      notes: 'Issued Zero-Trust Transit Pass to Reception',
    });

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: instId,
      event_type: 'WALKIN_TRANSIT_PASS_ISSUED',
      metadata: { visitorId, qrPasskey, hostId: host_id },
      timestamp: new Date().toISOString(),
    });

    // Real-time notification to Receptionist & Host
    broadcastToInstitution(instId, 'visitor_arrived_at_gate', { visitor: newVisitor });
    broadcastToUser(host_id, 'host_approval_requested', {
      visitorId: newVisitor.id,
      visitorName: newVisitor.visitor_name,
      purpose: newVisitor.purpose,
      phone: newVisitor.visitor_phone,
    });

    res.status(201).json({
      success: true,
      message: 'Walk-in transit pass generated. Visitor routed to Reception for host confirmation.',
      visitor: newVisitor,
    });
  }
);

/**
 * Gate Scan (Guard scans QR at gate -> sets status At-Gate)
 * Handles both POST /gate-scan with body and PUT/POST /:qr_passkey/gate-scan
 */
const handleGateScan = (req: AuthenticatedRequest, res: Response) => {
  const { vehicle_plate, items_on_hand } = req.body;
  const qrPasskey = (req.params.qr_passkey || req.body.qr_passkey || '').trim().toUpperCase();

  const visitor = Array.from(db.visitors.values()).find(
    (v) => v.qr_passkey.toUpperCase() === qrPasskey || v.id === qrPasskey
  );

  if (!visitor) {
    return res.status(404).json({ error: 'Invalid QR Passkey. No matching pre-registration found.' });
  }

  const lockdown = db.lockdownStates.get(visitor.institution_id);
  if (lockdown && lockdown.is_active) {
    return res.status(423).json({ error: 'Campus is under EMERGENCY LOCKDOWN. Gate entry rejected.' });
  }

  visitor.status = 'At-Gate';
  if (vehicle_plate) visitor.vehicle_plate = vehicle_plate;
  if (items_on_hand) visitor.items_on_hand = items_on_hand;
  db.visitors.set(visitor.id, visitor);

  db.visitLogs.push({
    id: 'log-' + Date.now(),
    visitor_id: visitor.id,
    action: 'Gate-Check-In',
    action_by: req.user!.userId,
    action_by_name: req.user!.full_name,
    timestamp: new Date().toISOString(),
    notes: items_on_hand ? `Tools/Items logged: ${items_on_hand}` : 'Gate check-in verified',
  });

  db.auditLogs.push({
    id: 'aud-' + Date.now(),
    actor_id: req.user!.userId,
    actor_name: req.user!.full_name,
    actor_role: req.user!.role,
    institution_id: visitor.institution_id,
    event_type: 'GATE_SCAN_VERIFIED',
    metadata: { visitorId: visitor.id, qrPasskey: visitor.qr_passkey },
    timestamp: new Date().toISOString(),
  });

  // Real-time event to Receptionist dashboard (Section 8.2)
  broadcastToInstitution(visitor.institution_id, 'visitor_arrived_at_gate', { visitor });
  broadcastToInstitution(visitor.institution_id, 'visitor_list_updated', { visitor });

  res.json({
    success: true,
    message: `Visitor '${visitor.visitor_name}' verified at gate. Transferred to Reception Queue.`,
    visitor,
  });
};

visitorsRouter.post('/gate-scan', authMiddleware, requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'), handleGateScan);
visitorsRouter.put('/:qr_passkey/gate-scan', authMiddleware, requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'), handleGateScan);
visitorsRouter.post('/:qr_passkey/gate-scan', authMiddleware, requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'), handleGateScan);

/**
 * Host Approval (Host approves walk-in / visit request)
 */
visitorsRouter.post(
  '/:id/host-approve',
  authMiddleware,
  requireRoles('Teacher', 'SchoolAdmin', 'SuperSchoolAdmin', 'Receptionist', 'SuperSystemAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const visitor = db.visitors.get(req.params.id);
    if (!visitor) return res.status(404).json({ error: 'Visitor not found.' });

    visitor.host_approved = true;
    db.visitors.set(visitor.id, visitor);

    db.visitLogs.push({
      id: 'log-' + Date.now(),
      visitor_id: visitor.id,
      action: 'Host-Approved',
      action_by: req.user!.userId,
      action_by_name: req.user!.full_name,
      timestamp: new Date().toISOString(),
      notes: 'Host confirmed visit authorization.',
    });

    broadcastToInstitution(visitor.institution_id, 'host_approved_notification', { visitor });
    broadcastToInstitution(visitor.institution_id, 'visitor_list_updated', { visitor });

    res.json({ success: true, message: 'Visit approved by host.', visitor });
  }
);

/**
 * Receptionist Confirms Identity & Prints Official Pass -> Status Checked-In
 * Handles both reception-checkin and reception-approve
 */
const handleReceptionCheckin = (req: AuthenticatedRequest, res: Response) => {
  const { badge_number } = req.body;
  const visitor = db.visitors.get(req.params.id);
  if (!visitor) return res.status(404).json({ error: 'Visitor not found.' });

  const lockdown = db.lockdownStates.get(visitor.institution_id);
  if (lockdown && lockdown.is_active) {
    return res.status(423).json({ error: 'Campus is under EMERGENCY LOCKDOWN. Pass issuance forbidden.' });
  }

  visitor.status = 'Checked-In';
  visitor.checked_in_at = new Date().toISOString();
  visitor.reception_checkin_time = new Date().toISOString();
  visitor.badge_number = badge_number || 'BADGE-#' + Math.floor(100 + Math.random() * 900);
  visitor.host_approved = true;
  db.visitors.set(visitor.id, visitor);

  db.visitLogs.push({
    id: 'log-' + Date.now(),
    visitor_id: visitor.id,
    action: 'Reception-Pass-Issued',
    action_by: req.user!.userId,
    action_by_name: req.user!.full_name,
    timestamp: new Date().toISOString(),
    notes: `Identity confirmed. Issued official pass ${visitor.badge_number}.`,
  });

  db.auditLogs.push({
    id: 'aud-' + Date.now(),
    actor_id: req.user!.userId,
    actor_name: req.user!.full_name,
    actor_role: req.user!.role,
    institution_id: visitor.institution_id,
    event_type: 'RECEPTION_PASS_ISSUED',
    metadata: { visitorId: visitor.id, badgeNumber: visitor.badge_number },
    timestamp: new Date().toISOString(),
  });

  // Notify Host in real-time
  broadcastToUser(visitor.host_id, 'visitor_checked_in_alert', { visitor });
  broadcastToInstitution(visitor.institution_id, 'visitor_list_updated', { visitor });

  res.json({
    success: true,
    message: `Identity confirmed. Pass ${visitor.badge_number} issued. Host notified.`,
    visitor,
  });
};

visitorsRouter.post('/:id/reception-checkin', authMiddleware, requireRoles('Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin', 'SuperSystemAdmin'), handleReceptionCheckin);
visitorsRouter.put('/:id/reception-checkin', authMiddleware, requireRoles('Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin', 'SuperSystemAdmin'), handleReceptionCheckin);
visitorsRouter.post('/:id/reception-approve', authMiddleware, requireRoles('Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin', 'SuperSystemAdmin'), handleReceptionCheckin);
visitorsRouter.put('/:id/reception-approve', authMiddleware, requireRoles('Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin', 'SuperSystemAdmin'), handleReceptionCheckin);

/**
 * Gate Check-out (Guard scans out leaving visitor)
 * Handles POST /checkout with body or PUT/POST /:qr_passkey/checkout
 */
const handleCheckout = (req: AuthenticatedRequest, res: Response) => {
  const { items_verified_returned, qr_passkey_or_badge, checkout_guard_notes } = req.body;
  const targetKey = (req.params.qr_passkey || qr_passkey_or_badge || req.body.qr_passkey || '').trim().toUpperCase();

  const visitor = Array.from(db.visitors.values()).find(
    (v) =>
      v.qr_passkey.toUpperCase() === targetKey ||
      (v.badge_number && v.badge_number.toUpperCase() === targetKey) ||
      v.id === targetKey
  );

  if (!visitor) {
    return res.status(404).json({ error: 'Visitor passkey or badge number not found.' });
  }

  visitor.status = 'Checked-Out';
  visitor.checked_out_at = new Date().toISOString();
  db.visitors.set(visitor.id, visitor);

  db.visitLogs.push({
    id: 'log-' + Date.now(),
    visitor_id: visitor.id,
    action: 'Gate-Check-Out',
    action_by: req.user!.userId,
    action_by_name: req.user!.full_name,
    timestamp: new Date().toISOString(),
    notes: checkout_guard_notes || (items_verified_returned ? 'Items/Tools verified returned.' : 'Visitor checked out.'),
  });

  db.auditLogs.push({
    id: 'aud-' + Date.now(),
    actor_id: req.user!.userId,
    actor_name: req.user!.full_name,
    actor_role: req.user!.role,
    institution_id: visitor.institution_id,
    event_type: 'VISITOR_CHECKED_OUT',
    metadata: { visitorId: visitor.id, checkedOutAt: visitor.checked_out_at },
    timestamp: new Date().toISOString(),
  });

  broadcastToInstitution(visitor.institution_id, 'visitor_list_updated', { visitor });

  res.json({
    success: true,
    message: `Visitor '${visitor.visitor_name}' successfully checked out.`,
    visitor,
  });
};

visitorsRouter.post('/checkout', authMiddleware, requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'), handleCheckout);
visitorsRouter.put('/:qr_passkey/checkout', authMiddleware, requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'), handleCheckout);
visitorsRouter.post('/:qr_passkey/checkout', authMiddleware, requireRoles('Guard', 'Receptionist', 'SchoolAdmin', 'SuperSchoolAdmin'), handleCheckout);
