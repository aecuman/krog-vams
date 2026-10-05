export type SubscriptionTier = 'Basic' | 'Premium' | 'Enterprise';
export type InstitutionStatus = 'Pending' | 'Active' | 'Suspended';
export type InvoiceStatus = 'Pending_Authorization' | 'Authorized' | 'Paid' | 'Cancelled';

export type UserRole =
  | 'SuperSystemAdmin'
  | 'PlatformAdmin'
  | 'Finance'
  | 'CustomerSupport'
  | 'SuperSchoolAdmin'
  | 'SchoolAdmin'
  | 'Receptionist'
  | 'Guard'
  | 'Teacher'
  | 'Parent';

export type RoleType = UserRole;
export type PickupProxy = AuthorizedProxy;

export type MFAMethod = 'SMS' | 'EMAIL' | 'TOTP';
export type UserStatus = 'Active' | 'Suspended';

export type VisitorType = 'Parent' | 'Vendor' | 'Walk-in';
export type VisitorStatus = 'Pre-registered' | 'At-Gate' | 'At-Reception' | 'Checked-In' | 'Checked-Out' | 'Cancelled';

export interface Institution {
  id: string;
  name: string;
  registration_no: string;
  tax_id: string;
  subscription_tier: SubscriptionTier;
  status: InstitutionStatus;
  billing_contact: string;
  physical_address: string;
  official_email: string;
  official_phone: string;
  created_at: string;
}

export interface Invoice {
  id: string;
  institution_id: string;
  amount: number;
  currency: string;
  tier: SubscriptionTier;
  period: string;
  status: InvoiceStatus;
  authorized_by?: string;
  created_at: string;
  paid_at?: string;
}

export interface User {
  id: string;
  institution_id: string | null; // null for system owner roles
  role: UserRole;
  sub_role: string | null; // e.g. 'On-duty', 'Check-in officer', 'Authorizer', 'Administration'
  full_name: string;
  email: string;
  phone_number: string;
  password_hash: string;
  govt_id_encrypted: string;
  profile_photo_url: string;
  mfa_enabled: boolean;
  mfa_method: MFAMethod;
  mfa_secret_encrypted: string | null;
  status: UserStatus;
  created_at: string;
  // KYC fields
  dob?: string;
  employee_id?: string;
  must_change_password?: boolean;
  govt_id_masked?: string;
}

export interface Student {
  id: string;
  institution_id: string;
  full_name: string;
  student_id_number: string;
  grade_class: string;
  grade?: string;
  class_room?: string;
  roll_number?: string;
  photo_url?: string;
}

export interface AuthorizedProxy {
  id: string;
  name: string;
  relation: string;
  phone: string;
  govt_id: string;
  photo_url?: string;
  is_active: boolean;
}

export interface ParentStudentLink {
  id: string;
  institution_id: string;
  parent_id: string;
  student_id: string;
  authorized_proxies: AuthorizedProxy[];
}

export interface Visitor {
  id: string;
  institution_id: string;
  visitor_name: string;
  visitor_phone: string;
  phone_number?: string;
  visitor_email?: string;
  visitor_type: VisitorType;
  host_id: string;
  host_name?: string;
  qr_passkey: string;
  vehicle_plate: string | null;
  items_on_hand: string | null;
  status: VisitorStatus;
  purpose: string;
  expected_arrival: string;
  badge_number?: string;
  host_approved?: boolean;
  transit_pass?: boolean;
  checked_in_at?: string;
  reception_checkin_time?: string;
  checked_out_at?: string;
  created_at: string;
}

export interface VisitLog {
  id: string;
  visitor_id: string;
  action: 'Gate-Check-In' | 'Reception-Pass-Issued' | 'Host-Approved' | 'Gate-Check-Out';
  action_by: string;
  action_by_name: string;
  timestamp: string;
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  institution_id: string;
  student_id: string;
  student_name: string;
  type: 'Drop-Off' | 'Pickup';
  handled_by_teacher_id: string;
  handled_by_teacher_name: string;
  verified_person_name: string;
  verified_person_role: 'Parent' | 'Proxy';
  timestamp: string;
  notes?: string;
}

export interface AuthSession {
  id: string;
  user_id: string;
  device_fingerprint: string;
  ip_address: string;
  mfa_verified: boolean;
  created_at: string;
  expires_at: string;
  is_active: boolean;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: UserRole | null;
  institution_id: string | null;
  event_type: string;
  metadata: Record<string, any>;
  timestamp: string;
}

export interface MFAChallenge {
  challenge_id: string;
  user_id: string;
  method: MFAMethod;
  otp_code: string; // hashed or temporary OTP
  expires_at: number;
  attempts: number;
}

export interface LockdownState {
  is_active: boolean;
  institution_id: string;
  requested_by_guard_id?: string;
  requested_by_guard_name?: string;
  requested_at?: string;
  authorized_by_admin_id?: string;
  authorized_by_admin_name?: string;
  authorized_at?: string;
  reason?: string;
}
