import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireRoles, AuthenticatedRequest } from '../rbac.js';
import { Institution, Invoice, SubscriptionTier } from '../../src/types.js';
import { hashPassword, encryptData } from '../crypto.js';

export const institutionsRouter = Router();

/**
 * List institutions (System Owner views all, School Admin views their own)
 */
institutionsRouter.get('/', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin', 'Finance', 'CustomerSupport'].includes(req.user!.role);

  if (isPlatformUser) {
    const list = Array.from(db.institutions.values());
    return res.json({ institutions: list });
  }

  if (req.user!.institutionId) {
    const inst = db.institutions.get(req.user!.institutionId);
    return res.json({ institutions: inst ? [inst] : [] });
  }

  res.json({ institutions: [] });
});

/**
 * Create new Institution (Platform Admin / Super System Admin)
 * Workflow 4.1 Step 1
 */
institutionsRouter.post(
  '/',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        name,
        registration_no,
        tax_id,
        subscription_tier,
        billing_contact,
        physical_address,
        official_email,
        official_phone,
        super_admin_name,
        super_admin_email,
        super_admin_phone,
        super_admin_govt_id,
      } = req.body;

      if (!name || !registration_no || !official_email) {
        return res.status(400).json({ error: 'Institution name, registration number, and official email are required.' });
      }

      // Check unique registration_no
      const existing = Array.from(db.institutions.values()).find(
        (i) => i.registration_no.toLowerCase() === registration_no.trim().toLowerCase()
      );
      if (existing) {
        return res.status(400).json({ error: 'An institution with this Registration Number already exists.' });
      }

      const instId = 'inst-' + Math.random().toString(36).substring(2, 9);
      const newInst: Institution = {
        id: instId,
        name: name.trim(),
        registration_no: registration_no.trim(),
        tax_id: tax_id?.trim() || 'N/A',
        subscription_tier: (subscription_tier as SubscriptionTier) || 'Premium',
        status: 'Pending',
        billing_contact: billing_contact?.trim() || official_email,
        physical_address: physical_address?.trim() || 'Pending address setup',
        official_email: official_email.trim(),
        official_phone: official_phone?.trim() || 'N/A',
        created_at: new Date().toISOString(),
      };

      db.institutions.set(instId, newInst);

      // Auto-generate initial onboarding invoice
      const tierPrices: Record<SubscriptionTier, number> = {
        Basic: 999,
        Premium: 1999,
        Enterprise: 3499,
      };

      const invoiceId = 'inv-' + Math.random().toString(36).substring(2, 9);
      const invoice: Invoice = {
        id: invoiceId,
        institution_id: instId,
        amount: tierPrices[newInst.subscription_tier] || 1999,
        currency: 'USD',
        tier: newInst.subscription_tier,
        period: 'Annual Plan (Initial)',
        status: 'Pending_Authorization',
        created_at: new Date().toISOString(),
      };
      db.invoices.set(invoiceId, invoice);

      // Pre-enrol initial SuperSchoolAdmin if details provided
      if (super_admin_email && super_admin_name) {
        const adminId = 'usr-' + Math.random().toString(36).substring(2, 9);
        const tempPasswordHash = await hashPassword('StJude2026!');
        db.users.set(adminId, {
          id: adminId,
          institution_id: instId,
          role: 'SuperSchoolAdmin',
          sub_role: 'Head of Institution',
          full_name: super_admin_name.trim(),
          email: super_admin_email.trim().toLowerCase(),
          phone_number: super_admin_phone?.trim() || official_phone || '+1 (555) 000-0000',
          password_hash: tempPasswordHash,
          govt_id_encrypted: encryptData(super_admin_govt_id || 'PENDING-GOVT-ID'),
          profile_photo_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
          mfa_enabled: true,
          mfa_method: 'EMAIL',
          mfa_secret_encrypted: null,
          status: 'Active',
          created_at: new Date().toISOString(),
          must_change_password: true,
        });
      }

      db.auditLogs.push({
        id: 'aud-' + Date.now(),
        actor_id: req.user!.userId,
        actor_name: req.user!.full_name,
        actor_role: req.user!.role,
        institution_id: instId,
        event_type: 'INSTITUTION_ONBOARDED',
        metadata: { name: newInst.name, tier: newInst.subscription_tier },
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        success: true,
        message: 'Institution created with status Pending. Initial subscription invoice generated.',
        institution: newInst,
        invoice,
      });
    } catch (err: any) {
      console.error('Error creating institution:', err);
      res.status(500).json({ error: 'Failed to create institution.' });
    }
  }
);

/**
 * Authorize Invoice (Platform Admin / Super System Admin)
 * Workflow 4.1 Step 2
 */
institutionsRouter.put(
  '/:id/invoices/:invoiceId/authorize',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const invoice = db.invoices.get(req.params.invoiceId);
    if (!invoice || invoice.institution_id !== req.params.id) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    invoice.status = 'Authorized';
    invoice.authorized_by = req.user!.userId;
    db.invoices.set(invoice.id, invoice);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: req.params.id,
      event_type: 'INVOICE_AUTHORIZED',
      metadata: { invoiceId: invoice.id, amount: invoice.amount },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Invoice authorized successfully.', invoice });
  }
);

/**
 * Reconcile / Pay Invoice (Finance / Super School Admin)
 * Workflow 4.1 Step 3
 */
institutionsRouter.put(
  '/:id/invoices/:invoiceId/pay',
  authMiddleware,
  requireRoles('Finance', 'SuperSystemAdmin', 'SuperSchoolAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const invoice = db.invoices.get(req.params.invoiceId);
    if (!invoice || invoice.institution_id !== req.params.id) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    invoice.status = 'Paid';
    invoice.paid_at = new Date().toISOString();
    db.invoices.set(invoice.id, invoice);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: req.params.id,
      event_type: 'INVOICE_PAID_RECONCILED',
      metadata: { invoiceId: invoice.id, amount: invoice.amount },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Payment reconciled and confirmed.', invoice });
  }
);

/**
 * Activate Institution (Platform Admin / Super System Admin)
 * Workflow 4.1 Step 4
 */
institutionsRouter.put(
  '/:id/activate',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const institution = db.institutions.get(req.params.id);
    if (!institution) {
      return res.status(404).json({ error: 'Institution not found.' });
    }

    institution.status = 'Active';
    db.institutions.set(institution.id, institution);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: institution.id,
      event_type: 'INSTITUTION_ACTIVATED',
      metadata: { institutionId: institution.id, name: institution.name },
      timestamp: new Date().toISOString(),
    });

    res.json({
      success: true,
      message: `Institution '${institution.name}' is now Active. Primary users can log in via centralized gateway.`,
      institution,
    });
  }
);

/**
 * Suspend / Reactivate Institution
 */
institutionsRouter.put(
  '/:id/status',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'PlatformAdmin'),
  (req: AuthenticatedRequest, res: Response) => {
    const { status } = req.body;
    if (!['Active', 'Suspended', 'Pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const institution = db.institutions.get(req.params.id);
    if (!institution) {
      return res.status(404).json({ error: 'Institution not found.' });
    }

    institution.status = status;
    db.institutions.set(institution.id, institution);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: institution.id,
      event_type: `INSTITUTION_${status.toUpperCase()}`,
      metadata: { status },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: `Institution status updated to ${status}.`, institution });
  }
);

/**
 * List Invoices for an institution (or all for Finance / SuperSystemAdmin)
 */
institutionsRouter.get('/:id/invoices', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const isPlatformUser = ['SuperSystemAdmin', 'PlatformAdmin', 'Finance'].includes(req.user!.role);
  if (!isPlatformUser && req.user!.institutionId !== req.params.id) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const invoices = Array.from(db.invoices.values()).filter((inv) => inv.institution_id === req.params.id);
  res.json({ invoices });
});

/**
 * Create new custom invoice for institution
 */
institutionsRouter.post(
  '/:id/invoices',
  authMiddleware,
  requireRoles('SuperSystemAdmin', 'Finance'),
  (req: AuthenticatedRequest, res: Response) => {
    const { amount, period, tier } = req.body;
    const inst = db.institutions.get(req.params.id);
    if (!inst) return res.status(404).json({ error: 'Institution not found.' });

    const invoiceId = 'inv-' + Math.random().toString(36).substring(2, 9);
    const invoice: Invoice = {
      id: invoiceId,
      institution_id: inst.id,
      amount: Number(amount) || 1000,
      currency: 'USD',
      tier: tier || inst.subscription_tier,
      period: period || 'Custom Billing Period',
      status: 'Pending_Authorization',
      created_at: new Date().toISOString(),
    };

    db.invoices.set(invoiceId, invoice);

    db.auditLogs.push({
      id: 'aud-' + Date.now(),
      actor_id: req.user!.userId,
      actor_name: req.user!.full_name,
      actor_role: req.user!.role,
      institution_id: inst.id,
      event_type: 'INVOICE_CREATED',
      metadata: { invoiceId, amount: invoice.amount },
      timestamp: new Date().toISOString(),
    });

    res.status(201).json({ success: true, invoice });
  }
);
