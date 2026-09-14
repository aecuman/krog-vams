import {
  Institution,
  User,
  Student,
  ParentStudentLink,
  Visitor,
  VisitLog,
  Invoice,
  AuthSession,
  AuditLog,
  MFAChallenge,
  LockdownState,
  AttendanceRecord,
} from '../src/types.js';
import { encryptData, hashPassword } from './crypto.js';

class InMemoryDB {
  institutions: Map<string, Institution> = new Map();
  users: Map<string, User> = new Map();
  students: Map<string, Student> = new Map();
  parentStudentLinks: Map<string, ParentStudentLink> = new Map();
  visitors: Map<string, Visitor> = new Map();
  visitLogs: VisitLog[] = [];
  invoices: Map<string, Invoice> = new Map();
  authSessions: Map<string, AuthSession> = new Map();
  auditLogs: AuditLog[] = [];
  mfaChallenges: Map<string, MFAChallenge> = new Map();
  lockdownStates: Map<string, LockdownState> = new Map();
  attendanceRecords: AttendanceRecord[] = [];

  // Rate limiting / lockout tracker
  loginAttempts: Map<string, { count: number; lockedUntil: number }> = new Map();

  async seed() {
    if (this.institutions.size > 0) return;

    console.log('🌱 Seeding KROG VAMS initial multi-tenant database...');

    // 1. Institution: St. Jude International Academy
    const instId = 'inst-st-jude-001';
    const institution: Institution = {
      id: instId,
      name: 'St. Jude International Academy',
      registration_no: 'EDU-REG-2024-8891',
      tax_id: 'TAX-88910023-A',
      subscription_tier: 'Enterprise',
      status: 'Active',
      billing_contact: 'billing@stjude.edu',
      physical_address: '742 Evergreen Terrace, West Hills Campus',
      official_email: 'info@stjude.edu',
      official_phone: '+1 (555) 234-5678',
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    };
    this.institutions.set(instId, institution);

    // 1b. Institution 2: Horizon STEM Academy (Pending onboarding)
    const instId2 = 'inst-horizon-002';
    const institution2: Institution = {
      id: instId2,
      name: 'Horizon STEM Academy',
      registration_no: 'EDU-REG-2025-4412',
      tax_id: 'TAX-44129981-B',
      subscription_tier: 'Premium',
      status: 'Pending',
      billing_contact: 'finance@horizonstem.edu',
      physical_address: '108 Innovation Boulevard, Tech District',
      official_email: 'contact@horizonstem.edu',
      official_phone: '+1 (555) 987-6543',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    };
    this.institutions.set(instId2, institution2);

    // 2. Invoices for St. Jude
    const inv1: Invoice = {
      id: 'inv-st-jude-2026-01',
      institution_id: instId,
      amount: 2500,
      currency: 'USD',
      tier: 'Enterprise',
      period: 'Q1-2026',
      status: 'Paid',
      authorized_by: 'usr-plat-admin-01',
      created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
      paid_at: new Date(Date.now() - 24 * 86400000).toISOString(),
    };
    this.invoices.set(inv1.id, inv1);

    // Invoice for Horizon STEM (Pending Authorization)
    const inv2: Invoice = {
      id: 'inv-horizon-2026-01',
      institution_id: instId2,
      amount: 1500,
      currency: 'USD',
      tier: 'Premium',
      period: 'Q1-2026',
      status: 'Pending_Authorization',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    };
    this.invoices.set(inv2.id, inv2);

    // Default universal password for demo accounts
    const defaultPasswordHash = await hashPassword('Password123!');

    // 3. Seed Users for System Owner Engine & Institution Engine
    const usersToSeed: Partial<User>[] = [
      // Platform / System Owner Roles
      {
        id: 'usr-super-sys-01',
        institution_id: null,
        role: 'SuperSystemAdmin',
        sub_role: 'Platform Owner',
        full_name: 'Alexander Sterling',
        email: 'superadmin@krogvams.com',
        phone_number: '+1 (555) 000-0001',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('PASSPORT-USA-99201928'),
        profile_photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'EMAIL',
        mfa_secret_encrypted: encryptData('KROG_VAMS_SECRET_TOTP_01'),
        status: 'Active',
        created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
      },
      {
        id: 'usr-plat-admin-01',
        institution_id: null,
        role: 'PlatformAdmin',
        sub_role: 'Platform Operations',
        full_name: 'Elena Rostova',
        email: 'platform@krogvams.com',
        phone_number: '+1 (555) 000-0002',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('DL-CA-4491028'),
        profile_photo_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'SMS',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 50 * 86400000).toISOString(),
      },
      {
        id: 'usr-finance-01',
        institution_id: null,
        role: 'Finance',
        sub_role: 'Billing Lead',
        full_name: 'Marcus Vance',
        email: 'finance@krogvams.com',
        phone_number: '+1 (555) 000-0003',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('DL-NY-9018281'),
        profile_photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'EMAIL',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
      },
      {
        id: 'usr-support-01',
        institution_id: null,
        role: 'CustomerSupport',
        sub_role: 'Tier 2 Support',
        full_name: 'Chloe Bennett',
        email: 'support@krogvams.com',
        phone_number: '+1 (555) 000-0004',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('DL-TX-5510293'),
        profile_photo_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'EMAIL',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
      },

      // St. Jude Institution Roles
      {
        id: 'usr-school-super-01',
        institution_id: instId,
        role: 'SuperSchoolAdmin',
        sub_role: 'Head of School / Principal',
        full_name: 'Dr. Arthur Pendelton',
        email: 'principal@stjude.edu',
        phone_number: '+1 (555) 234-1001',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('GOVT-ID-SSN-8812'),
        profile_photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'EMAIL',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 28 * 86400000).toISOString(),
        dob: '1974-05-14',
        employee_id: 'EMP-SJA-001',
      },
      {
        id: 'usr-school-admin-01',
        institution_id: instId,
        role: 'SchoolAdmin',
        sub_role: 'Dean of Operations',
        full_name: 'Rachel Gallagher',
        email: 'admin@stjude.edu',
        phone_number: '+1 (555) 234-1002',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('GOVT-ID-DL-448102'),
        profile_photo_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'SMS',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
        dob: '1982-11-03',
        employee_id: 'EMP-SJA-002',
      },
      {
        id: 'usr-reception-01',
        institution_id: instId,
        role: 'Receptionist',
        sub_role: 'Main Gate Receptionist',
        full_name: 'Sophia Castillo',
        email: 'reception@stjude.edu',
        phone_number: '+1 (555) 234-1003',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('GOVT-ID-DL-991023'),
        profile_photo_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'SMS',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
        dob: '1995-02-18',
        employee_id: 'EMP-SJA-010',
      },
      {
        id: 'usr-guard-01',
        institution_id: instId,
        role: 'Guard',
        sub_role: 'Check-in Officer',
        full_name: 'Officer David Briggs',
        email: 'guard@stjude.edu',
        phone_number: '+1 (555) 234-1004',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('GOVT-ID-SEC-77401'),
        profile_photo_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'SMS',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
        dob: '1988-08-22',
        employee_id: 'EMP-SJA-021',
      },
      {
        id: 'usr-teacher-01',
        institution_id: instId,
        role: 'Teacher',
        sub_role: 'On-duty',
        full_name: 'Mrs. Emily Zhang',
        email: 'teacher@stjude.edu',
        phone_number: '+1 (555) 234-1005',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('GOVT-ID-TEA-33921'),
        profile_photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'EMAIL',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
        dob: '1990-09-12',
        employee_id: 'EMP-SJA-035',
      },
      {
        id: 'usr-parent-01',
        institution_id: instId,
        role: 'Parent',
        sub_role: 'Guardian',
        full_name: 'Sarah Jenkins-Vance',
        email: 'parent@stjude.edu',
        phone_number: '+1 (555) 234-1006',
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData('GOVT-ID-DL-552910'),
        profile_photo_url: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=150&auto=format&fit=crop&q=80',
        mfa_enabled: true,
        mfa_method: 'SMS',
        mfa_secret_encrypted: null,
        status: 'Active',
        created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
      },
    ];

    for (const u of usersToSeed) {
      this.users.set(u.id!, u as User);
    }

    // 4. Students
    const student1: Student = {
      id: 'stu-001',
      institution_id: instId,
      full_name: 'Leo Vance',
      student_id_number: 'STU-2026-081',
      grade_class: 'Grade 4 - Maple Room',
      grade: 'Grade 4',
      class_room: 'Maple Room',
      roll_number: '14',
      photo_url: 'https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=150&auto=format&fit=crop&q=80',
    };
    const student2: Student = {
      id: 'stu-002',
      institution_id: instId,
      full_name: 'Maya Vance',
      student_id_number: 'STU-2026-082',
      grade_class: 'Grade 2 - Oak Room',
      grade: 'Grade 2',
      class_room: 'Oak Room',
      roll_number: '09',
      photo_url: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=150&auto=format&fit=crop&q=80',
    };
    this.students.set(student1.id, student1);
    this.students.set(student2.id, student2);

    // 5. Parent-Student Links & Authorized Proxies
    const proxies: any[] = [
      {
        id: 'prx-001',
        name: 'James Jenkins (Grandfather)',
        relation: 'Grandfather',
        phone: '+1 (555) 771-0022',
        govt_id: 'DL-WA-881923',
        is_active: true,
      },
      {
        id: 'prx-002',
        name: 'Maria Sanchez (Designated Family Driver)',
        relation: 'Authorized Driver',
        phone: '+1 (555) 443-8819',
        govt_id: 'DL-WA-992011',
        is_active: true,
      },
    ];

    const pLink1: ParentStudentLink = {
      id: 'psl-001',
      institution_id: instId,
      parent_id: 'usr-parent-01',
      student_id: 'stu-001',
      authorized_proxies: proxies,
    };
    const pLink2: ParentStudentLink = {
      id: 'psl-002',
      institution_id: instId,
      parent_id: 'usr-parent-01',
      student_id: 'stu-002',
      authorized_proxies: proxies,
    };
    this.parentStudentLinks.set(pLink1.id, pLink1);
    this.parentStudentLinks.set(pLink2.id, pLink2);

    // 6. Pre-seeded Visitors across all four workflow states
    const visitorsToSeed: Visitor[] = [
      {
        id: 'vis-sched-001',
        institution_id: instId,
        visitor_name: 'Robert Thorne',
        visitor_phone: '+1 (555) 888-2910',
        visitor_email: 'robert.thorne@example.com',
        visitor_type: 'Parent',
        host_id: 'usr-teacher-01',
        host_name: 'Mrs. Emily Zhang',
        qr_passkey: 'QR-SCHED-THORNE-991',
        vehicle_plate: '7ABC123',
        items_on_hand: 'Portfolio notebook, parent notes',
        status: 'Pre-registered',
        purpose: 'Semester 1 Progress Evaluation & IEP Consultation',
        expected_arrival: new Date().toISOString(),
        created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
      },
      {
        id: 'vis-vendor-002',
        institution_id: instId,
        visitor_name: 'Apex Lab Solutions (Tech: Tyler Vance)',
        visitor_phone: '+1 (555) 345-6789',
        visitor_type: 'Vendor',
        host_id: 'usr-school-admin-01',
        host_name: 'Rachel Gallagher',
        qr_passkey: 'QR-VEND-APEX-442',
        vehicle_plate: 'VAN-TECH-89',
        items_on_hand: 'Toolbox (12 drills, 3 multimeters, fiber optic tester)',
        status: 'At-Gate',
        purpose: 'Science Wing Smart Board Calibration & Router Servicing',
        expected_arrival: new Date().toISOString(),
        created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      },
      {
        id: 'vis-walkin-003',
        institution_id: instId,
        visitor_name: 'Carlos Rivera',
        visitor_phone: '+1 (555) 912-4433',
        visitor_type: 'Walk-in',
        host_id: 'usr-teacher-01',
        host_name: 'Mrs. Emily Zhang',
        qr_passkey: 'QR-WALK-RIVERA-109',
        vehicle_plate: null,
        items_on_hand: 'Package / Documents envelope',
        status: 'At-Reception',
        purpose: 'Drop off urgent medicine and discuss field trip permission',
        expected_arrival: new Date().toISOString(),
        transit_pass: true,
        host_approved: false,
        created_at: new Date(Date.now() - 30 * 60000).toISOString(),
      },
      {
        id: 'vis-active-004',
        institution_id: instId,
        visitor_name: 'Dr. Hannah Wells (District Inspector)',
        visitor_phone: '+1 (555) 444-1290',
        visitor_type: 'Walk-in',
        host_id: 'usr-school-super-01',
        host_name: 'Dr. Arthur Pendelton',
        qr_passkey: 'QR-ACTIVE-WELLS-883',
        vehicle_plate: 'GOV-5541',
        items_on_hand: 'Laptop case, state accreditation clipboard',
        status: 'Checked-In',
        purpose: 'Annual Campus Safety & Health Inspection',
        expected_arrival: new Date(Date.now() - 2 * 3600000).toISOString(),
        badge_number: 'BADGE-#042',
        host_approved: true,
        checked_in_at: new Date(Date.now() - 90 * 60000).toISOString(),
        created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
      },
    ];

    for (const v of visitorsToSeed) {
      this.visitors.set(v.id, v);
    }

    // 7. Initial Audit logs
    this.auditLogs.push(
      {
        id: 'aud-001',
        actor_id: 'usr-plat-admin-01',
        actor_name: 'Elena Rostova',
        actor_role: 'PlatformAdmin',
        institution_id: instId,
        event_type: 'INSTITUTION_ACTIVATED',
        metadata: { name: 'St. Jude International Academy', tier: 'Enterprise' },
        timestamp: new Date(Date.now() - 28 * 86400000).toISOString(),
      },
      {
        id: 'aud-002',
        actor_id: 'usr-school-super-01',
        actor_name: 'Dr. Arthur Pendelton',
        actor_role: 'SuperSchoolAdmin',
        institution_id: instId,
        event_type: 'STAFF_ENROLLED',
        metadata: { role: 'Guard', email: 'guard@stjude.edu' },
        timestamp: new Date(Date.now() - 20 * 86400000).toISOString(),
      }
    );

    // Initial lockdown state
    this.lockdownStates.set(instId, {
      is_active: false,
      institution_id: instId,
    });

    console.log('✅ Database seeded successfully with St. Jude demo accounts!');
  }
}

export const db = new InMemoryDB();
// Run seed immediately
db.seed();
