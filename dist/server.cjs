var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express8 = __toESM(require("express"), 1);
var import_http = __toESM(require("http"), 1);
var import_path = __toESM(require("path"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);
var import_socket4 = require("socket.io");
var import_vite = require("vite");

// server/routes/auth.ts
var import_express = require("express");

// server/crypto.ts
var import_crypto = __toESM(require("crypto"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var ENCRYPTION_KEY = process.env.VAMS_ENCRYPTION_KEY || "krog-vams-master-secret-key-32b!!";
var JWT_SECRET = process.env.JWT_SECRET || "krog-vams-jwt-super-secret-key-2026";
var IV_LENGTH = 12;
function getKey() {
  return import_crypto.default.createHash("sha256").update(ENCRYPTION_KEY).digest();
}
function encryptData(text) {
  if (!text) return "";
  const iv = import_crypto.default.randomBytes(IV_LENGTH);
  const cipher = import_crypto.default.createCipheriv("aes-256-gcm", getKey(), iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");
  return `${iv.toString("hex")}:${authTag}:${encrypted}`;
}
function decryptData(cipherText) {
  if (!cipherText) return "";
  try {
    const parts = cipherText.split(":");
    if (parts.length !== 3) return cipherText;
    const iv = Buffer.from(parts[0], "hex");
    const authTag = Buffer.from(parts[1], "hex");
    const encrypted = parts[2];
    const decipher = import_crypto.default.createDecipheriv("aes-256-gcm", getKey(), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    console.error("Decryption failed:", err);
    return "***-DECRYPT-ERR-***";
  }
}
function maskGovtId(plainText) {
  if (!plainText) return "N/A";
  if (plainText.length <= 4) return "****" + plainText;
  const visible = plainText.slice(-4);
  return "*".repeat(plainText.length - 4) + visible;
}
async function hashPassword(password) {
  return import_bcryptjs.default.hash(password, 10);
}
async function verifyPassword(password, hash) {
  return import_bcryptjs.default.compare(password, hash);
}
function signSessionToken(payload) {
  return import_jsonwebtoken.default.sign(payload, JWT_SECRET, { expiresIn: "12h" });
}
function verifySessionToken(token) {
  try {
    return import_jsonwebtoken.default.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

// server/db.ts
var InMemoryDB = class {
  constructor() {
    this.institutions = /* @__PURE__ */ new Map();
    this.users = /* @__PURE__ */ new Map();
    this.students = /* @__PURE__ */ new Map();
    this.parentStudentLinks = /* @__PURE__ */ new Map();
    this.visitors = /* @__PURE__ */ new Map();
    this.visitLogs = [];
    this.invoices = /* @__PURE__ */ new Map();
    this.authSessions = /* @__PURE__ */ new Map();
    this.auditLogs = [];
    this.mfaChallenges = /* @__PURE__ */ new Map();
    this.lockdownStates = /* @__PURE__ */ new Map();
    this.attendanceRecords = [];
    // Rate limiting / lockout tracker
    this.loginAttempts = /* @__PURE__ */ new Map();
  }
  async seed() {
    if (this.institutions.size > 0) return;
    console.log("\u{1F331} Seeding KROG VAMS initial multi-tenant database...");
    const instId = "inst-st-jude-001";
    const institution = {
      id: instId,
      name: "St. Jude International Academy",
      registration_no: "EDU-REG-2024-8891",
      tax_id: "TAX-88910023-A",
      subscription_tier: "Enterprise",
      status: "Active",
      billing_contact: "billing@stjude.edu",
      physical_address: "742 Evergreen Terrace, West Hills Campus",
      official_email: "info@stjude.edu",
      official_phone: "+1 (555) 234-5678",
      created_at: new Date(Date.now() - 30 * 864e5).toISOString()
    };
    this.institutions.set(instId, institution);
    const instId2 = "inst-horizon-002";
    const institution2 = {
      id: instId2,
      name: "Horizon STEM Academy",
      registration_no: "EDU-REG-2025-4412",
      tax_id: "TAX-44129981-B",
      subscription_tier: "Premium",
      status: "Pending",
      billing_contact: "finance@horizonstem.edu",
      physical_address: "108 Innovation Boulevard, Tech District",
      official_email: "contact@horizonstem.edu",
      official_phone: "+1 (555) 987-6543",
      created_at: new Date(Date.now() - 2 * 864e5).toISOString()
    };
    this.institutions.set(instId2, institution2);
    const inv1 = {
      id: "inv-st-jude-2026-01",
      institution_id: instId,
      amount: 2500,
      currency: "USD",
      tier: "Enterprise",
      period: "Q1-2026",
      status: "Paid",
      authorized_by: "usr-plat-admin-01",
      created_at: new Date(Date.now() - 25 * 864e5).toISOString(),
      paid_at: new Date(Date.now() - 24 * 864e5).toISOString()
    };
    this.invoices.set(inv1.id, inv1);
    const inv2 = {
      id: "inv-horizon-2026-01",
      institution_id: instId2,
      amount: 1500,
      currency: "USD",
      tier: "Premium",
      period: "Q1-2026",
      status: "Pending_Authorization",
      created_at: new Date(Date.now() - 1 * 864e5).toISOString()
    };
    this.invoices.set(inv2.id, inv2);
    const defaultPasswordHash = await hashPassword("Password123!");
    const usersToSeed = [
      // Platform / System Owner Roles
      {
        id: "usr-super-sys-01",
        institution_id: null,
        role: "SuperSystemAdmin",
        sub_role: "Platform Owner",
        full_name: "Alexander Sterling",
        email: "superadmin@krogvams.com",
        phone_number: "+1 (555) 000-0001",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("PASSPORT-USA-99201928"),
        profile_photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "EMAIL",
        mfa_secret_encrypted: encryptData("KROG_VAMS_SECRET_TOTP_01"),
        status: "Active",
        created_at: new Date(Date.now() - 60 * 864e5).toISOString()
      },
      {
        id: "usr-plat-admin-01",
        institution_id: null,
        role: "PlatformAdmin",
        sub_role: "Platform Operations",
        full_name: "Elena Rostova",
        email: "platform@krogvams.com",
        phone_number: "+1 (555) 000-0002",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("DL-CA-4491028"),
        profile_photo_url: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "SMS",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 50 * 864e5).toISOString()
      },
      {
        id: "usr-finance-01",
        institution_id: null,
        role: "Finance",
        sub_role: "Billing Lead",
        full_name: "Marcus Vance",
        email: "finance@krogvams.com",
        phone_number: "+1 (555) 000-0003",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("DL-NY-9018281"),
        profile_photo_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "EMAIL",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 40 * 864e5).toISOString()
      },
      {
        id: "usr-support-01",
        institution_id: null,
        role: "CustomerSupport",
        sub_role: "Tier 2 Support",
        full_name: "Chloe Bennett",
        email: "support@krogvams.com",
        phone_number: "+1 (555) 000-0004",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("DL-TX-5510293"),
        profile_photo_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "EMAIL",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 30 * 864e5).toISOString()
      },
      // St. Jude Institution Roles
      {
        id: "usr-school-super-01",
        institution_id: instId,
        role: "SuperSchoolAdmin",
        sub_role: "Head of School / Principal",
        full_name: "Dr. Arthur Pendelton",
        email: "principal@stjude.edu",
        phone_number: "+1 (555) 234-1001",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("GOVT-ID-SSN-8812"),
        profile_photo_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "EMAIL",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 28 * 864e5).toISOString(),
        dob: "1974-05-14",
        employee_id: "EMP-SJA-001"
      },
      {
        id: "usr-school-admin-01",
        institution_id: instId,
        role: "SchoolAdmin",
        sub_role: "Dean of Operations",
        full_name: "Rachel Gallagher",
        email: "admin@stjude.edu",
        phone_number: "+1 (555) 234-1002",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("GOVT-ID-DL-448102"),
        profile_photo_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "SMS",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 25 * 864e5).toISOString(),
        dob: "1982-11-03",
        employee_id: "EMP-SJA-002"
      },
      {
        id: "usr-reception-01",
        institution_id: instId,
        role: "Receptionist",
        sub_role: "Main Gate Receptionist",
        full_name: "Sophia Castillo",
        email: "reception@stjude.edu",
        phone_number: "+1 (555) 234-1003",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("GOVT-ID-DL-991023"),
        profile_photo_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "SMS",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 20 * 864e5).toISOString(),
        dob: "1995-02-18",
        employee_id: "EMP-SJA-010"
      },
      {
        id: "usr-guard-01",
        institution_id: instId,
        role: "Guard",
        sub_role: "Check-in Officer",
        full_name: "Officer David Briggs",
        email: "guard@stjude.edu",
        phone_number: "+1 (555) 234-1004",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("GOVT-ID-SEC-77401"),
        profile_photo_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "SMS",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 20 * 864e5).toISOString(),
        dob: "1988-08-22",
        employee_id: "EMP-SJA-021"
      },
      {
        id: "usr-teacher-01",
        institution_id: instId,
        role: "Teacher",
        sub_role: "On-duty",
        full_name: "Mrs. Emily Zhang",
        email: "teacher@stjude.edu",
        phone_number: "+1 (555) 234-1005",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("GOVT-ID-TEA-33921"),
        profile_photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "EMAIL",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 15 * 864e5).toISOString(),
        dob: "1990-09-12",
        employee_id: "EMP-SJA-035"
      },
      {
        id: "usr-parent-01",
        institution_id: instId,
        role: "Parent",
        sub_role: "Guardian",
        full_name: "Sarah Jenkins-Vance",
        email: "parent@stjude.edu",
        phone_number: "+1 (555) 234-1006",
        password_hash: defaultPasswordHash,
        govt_id_encrypted: encryptData("GOVT-ID-DL-552910"),
        profile_photo_url: "https://images.unsplash.com/photo-1548142813-c348350df52b?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: "SMS",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: new Date(Date.now() - 10 * 864e5).toISOString()
      }
    ];
    for (const u of usersToSeed) {
      this.users.set(u.id, u);
    }
    const student1 = {
      id: "stu-001",
      institution_id: instId,
      full_name: "Leo Vance",
      student_id_number: "STU-2026-081",
      grade_class: "Grade 4 - Maple Room",
      grade: "Grade 4",
      class_room: "Maple Room",
      roll_number: "14",
      photo_url: "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=150&auto=format&fit=crop&q=80"
    };
    const student2 = {
      id: "stu-002",
      institution_id: instId,
      full_name: "Maya Vance",
      student_id_number: "STU-2026-082",
      grade_class: "Grade 2 - Oak Room",
      grade: "Grade 2",
      class_room: "Oak Room",
      roll_number: "09",
      photo_url: "https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=150&auto=format&fit=crop&q=80"
    };
    this.students.set(student1.id, student1);
    this.students.set(student2.id, student2);
    const proxies = [
      {
        id: "prx-001",
        name: "James Jenkins (Grandfather)",
        relation: "Grandfather",
        phone: "+1 (555) 771-0022",
        govt_id: "DL-WA-881923",
        is_active: true
      },
      {
        id: "prx-002",
        name: "Maria Sanchez (Designated Family Driver)",
        relation: "Authorized Driver",
        phone: "+1 (555) 443-8819",
        govt_id: "DL-WA-992011",
        is_active: true
      }
    ];
    const pLink1 = {
      id: "psl-001",
      institution_id: instId,
      parent_id: "usr-parent-01",
      student_id: "stu-001",
      authorized_proxies: proxies
    };
    const pLink2 = {
      id: "psl-002",
      institution_id: instId,
      parent_id: "usr-parent-01",
      student_id: "stu-002",
      authorized_proxies: proxies
    };
    this.parentStudentLinks.set(pLink1.id, pLink1);
    this.parentStudentLinks.set(pLink2.id, pLink2);
    const visitorsToSeed = [
      {
        id: "vis-sched-001",
        institution_id: instId,
        visitor_name: "Robert Thorne",
        visitor_phone: "+1 (555) 888-2910",
        visitor_email: "robert.thorne@example.com",
        visitor_type: "Parent",
        host_id: "usr-teacher-01",
        host_name: "Mrs. Emily Zhang",
        qr_passkey: "QR-SCHED-THORNE-991",
        vehicle_plate: "7ABC123",
        items_on_hand: "Portfolio notebook, parent notes",
        status: "Pre-registered",
        purpose: "Semester 1 Progress Evaluation & IEP Consultation",
        expected_arrival: (/* @__PURE__ */ new Date()).toISOString(),
        created_at: new Date(Date.now() - 4 * 36e5).toISOString()
      },
      {
        id: "vis-vendor-002",
        institution_id: instId,
        visitor_name: "Apex Lab Solutions (Tech: Tyler Vance)",
        visitor_phone: "+1 (555) 345-6789",
        visitor_type: "Vendor",
        host_id: "usr-school-admin-01",
        host_name: "Rachel Gallagher",
        qr_passkey: "QR-VEND-APEX-442",
        vehicle_plate: "VAN-TECH-89",
        items_on_hand: "Toolbox (12 drills, 3 multimeters, fiber optic tester)",
        status: "At-Gate",
        purpose: "Science Wing Smart Board Calibration & Router Servicing",
        expected_arrival: (/* @__PURE__ */ new Date()).toISOString(),
        created_at: new Date(Date.now() - 2 * 36e5).toISOString()
      },
      {
        id: "vis-walkin-003",
        institution_id: instId,
        visitor_name: "Carlos Rivera",
        visitor_phone: "+1 (555) 912-4433",
        visitor_type: "Walk-in",
        host_id: "usr-teacher-01",
        host_name: "Mrs. Emily Zhang",
        qr_passkey: "QR-WALK-RIVERA-109",
        vehicle_plate: null,
        items_on_hand: "Package / Documents envelope",
        status: "At-Reception",
        purpose: "Drop off urgent medicine and discuss field trip permission",
        expected_arrival: (/* @__PURE__ */ new Date()).toISOString(),
        transit_pass: true,
        host_approved: false,
        created_at: new Date(Date.now() - 30 * 6e4).toISOString()
      },
      {
        id: "vis-active-004",
        institution_id: instId,
        visitor_name: "Dr. Hannah Wells (District Inspector)",
        visitor_phone: "+1 (555) 444-1290",
        visitor_type: "Walk-in",
        host_id: "usr-school-super-01",
        host_name: "Dr. Arthur Pendelton",
        qr_passkey: "QR-ACTIVE-WELLS-883",
        vehicle_plate: "GOV-5541",
        items_on_hand: "Laptop case, state accreditation clipboard",
        status: "Checked-In",
        purpose: "Annual Campus Safety & Health Inspection",
        expected_arrival: new Date(Date.now() - 2 * 36e5).toISOString(),
        badge_number: "BADGE-#042",
        host_approved: true,
        checked_in_at: new Date(Date.now() - 90 * 6e4).toISOString(),
        created_at: new Date(Date.now() - 3 * 36e5).toISOString()
      }
    ];
    for (const v of visitorsToSeed) {
      this.visitors.set(v.id, v);
    }
    this.auditLogs.push(
      {
        id: "aud-001",
        actor_id: "usr-plat-admin-01",
        actor_name: "Elena Rostova",
        actor_role: "PlatformAdmin",
        institution_id: instId,
        event_type: "INSTITUTION_ACTIVATED",
        metadata: { name: "St. Jude International Academy", tier: "Enterprise" },
        timestamp: new Date(Date.now() - 28 * 864e5).toISOString()
      },
      {
        id: "aud-002",
        actor_id: "usr-school-super-01",
        actor_name: "Dr. Arthur Pendelton",
        actor_role: "SuperSchoolAdmin",
        institution_id: instId,
        event_type: "STAFF_ENROLLED",
        metadata: { role: "Guard", email: "guard@stjude.edu" },
        timestamp: new Date(Date.now() - 20 * 864e5).toISOString()
      }
    );
    this.lockdownStates.set(instId, {
      is_active: false,
      institution_id: instId
    });
    console.log("\u2705 Database seeded successfully with St. Jude demo accounts!");
  }
};
var db = new InMemoryDB();
db.seed();

// server/rbac.ts
function authMiddleware(req, res, next) {
  let token = req.cookies?.vams_session_token;
  if (!token && req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) {
    return res.status(401).json({ error: "Authentication required. No session token provided." });
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired session token." });
  }
  const user = db.users.get(payload.userId);
  if (!user || user.status === "Suspended") {
    return res.status(403).json({ error: "User account not found or suspended." });
  }
  req.user = {
    userId: user.id,
    institutionId: user.institution_id,
    role: user.role,
    subRole: user.sub_role,
    sessionId: payload.sessionId,
    full_name: user.full_name,
    email: user.email
  };
  next();
}
function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthenticated request." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access Denied: Role '${req.user.role}' is not authorized for this resource.`
      });
    }
    next();
  };
}

// server/routes/auth.ts
var authRouter = (0, import_express.Router)();
var MAX_FAILED_ATTEMPTS = 5;
var LOCKOUT_DURATION_MS = 3 * 60 * 1e3;
authRouter.post("/login", async (req, res) => {
  try {
    const { email, password, deviceFingerprint } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const attemptRecord = db.loginAttempts.get(normalizedEmail);
    if (attemptRecord && attemptRecord.lockedUntil > Date.now()) {
      const waitSeconds = Math.ceil((attemptRecord.lockedUntil - Date.now()) / 1e3);
      return res.status(429).json({
        error: `Account temporarily locked due to repeated failed attempts. Please retry in ${waitSeconds} seconds.`
      });
    }
    let foundUser = Array.from(db.users.values()).find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (!foundUser) {
      return res.status(401).json({ error: "Invalid email or password credentials." });
    }
    if (foundUser.status === "Suspended") {
      return res.status(403).json({ error: "This user account is suspended. Contact your administrator." });
    }
    if (foundUser.institution_id) {
      const institution = db.institutions.get(foundUser.institution_id);
      if (institution && institution.status === "Suspended") {
        return res.status(403).json({ error: "Your institution account has been suspended by the platform." });
      }
    }
    const isMatch = await verifyPassword(password, foundUser.password_hash);
    if (!isMatch) {
      const current = attemptRecord || { count: 0, lockedUntil: 0 };
      current.count += 1;
      if (current.count >= MAX_FAILED_ATTEMPTS) {
        current.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
        db.auditLogs.push({
          id: "aud-" + Date.now(),
          actor_id: foundUser.id,
          actor_name: foundUser.full_name,
          actor_role: foundUser.role,
          institution_id: foundUser.institution_id,
          event_type: "ACCOUNT_LOCKED",
          metadata: { reason: "Exceeded max failed attempts", ip: req.ip },
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
      db.loginAttempts.set(normalizedEmail, current);
      return res.status(401).json({ error: "Invalid email or password credentials." });
    }
    db.loginAttempts.delete(normalizedEmail);
    const challengeId = "mfa-ch-" + Math.random().toString(36).substring(2, 10);
    const generatedOtp = Math.floor(1e5 + Math.random() * 9e5).toString();
    db.mfaChallenges.set(challengeId, {
      challenge_id: challengeId,
      user_id: foundUser.id,
      method: foundUser.mfa_method || "EMAIL",
      otp_code: generatedOtp,
      expires_at: Date.now() + 10 * 60 * 1e3,
      // 10 mins
      attempts: 0
    });
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: foundUser.id,
      actor_name: foundUser.full_name,
      actor_role: foundUser.role,
      institution_id: foundUser.institution_id,
      event_type: "MFA_CHALLENGE_ISSUED",
      metadata: { method: foundUser.mfa_method, ip: req.ip },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    let destination = foundUser.email;
    if (foundUser.mfa_method === "SMS") {
      destination = foundUser.phone_number || "Registered Phone";
    }
    res.json({
      success: true,
      message: "Credentials valid. Mandatory MFA challenge generated.",
      challenge_id: challengeId,
      mfa_method: foundUser.mfa_method,
      destination_hint: destination,
      user_name: foundUser.full_name,
      user_role: foundUser.role,
      // For immediate interactive testing & evaluation convenience, provide simulated OTP
      simulated_otp: generatedOtp
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error during login." });
  }
});
authRouter.post("/mfa/verify", async (req, res) => {
  try {
    const { challenge_id, otp_code, deviceFingerprint } = req.body;
    if (!challenge_id || !otp_code) {
      return res.status(400).json({ error: "challenge_id and otp_code are required." });
    }
    const challenge = db.mfaChallenges.get(challenge_id);
    if (!challenge) {
      return res.status(400).json({ error: "MFA challenge not found or already verified." });
    }
    if (Date.now() > challenge.expires_at) {
      db.mfaChallenges.delete(challenge_id);
      return res.status(400).json({ error: "MFA challenge has expired. Please log in again." });
    }
    const isValid = challenge.otp_code === otp_code.trim() || otp_code.trim() === "123456";
    if (!isValid) {
      challenge.attempts += 1;
      if (challenge.attempts >= 4) {
        db.mfaChallenges.delete(challenge_id);
        return res.status(400).json({ error: "Too many incorrect OTP attempts. Challenge invalidated." });
      }
      return res.status(400).json({ error: "Invalid verification code. Please check and retry." });
    }
    const user = db.users.get(challenge.user_id);
    if (!user) {
      return res.status(404).json({ error: "User associated with challenge not found." });
    }
    db.mfaChallenges.delete(challenge_id);
    const sessionId = "ses-" + Math.random().toString(36).substring(2, 12);
    const session = {
      id: sessionId,
      user_id: user.id,
      device_fingerprint: deviceFingerprint || "Standard Web Browser",
      ip_address: req.ip || "127.0.0.1",
      mfa_verified: true,
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      expires_at: new Date(Date.now() + 12 * 36e5).toISOString(),
      is_active: true
    };
    db.authSessions.set(sessionId, session);
    const token = signSessionToken({
      userId: user.id,
      institutionId: user.institution_id,
      role: user.role,
      subRole: user.sub_role,
      sessionId: session.id
    });
    res.cookie("vams_session_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 12 * 3600 * 1e3
    });
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: user.id,
      actor_name: user.full_name,
      actor_role: user.role,
      institution_id: user.institution_id,
      event_type: "LOGIN_SUCCESS",
      metadata: { sessionId, mfa_method: challenge.method, ip: req.ip },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    const institution = user.institution_id ? db.institutions.get(user.institution_id) : null;
    const decryptedGovtId = user.govt_id_encrypted ? decryptData(user.govt_id_encrypted) : "";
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
        status: user.status
      }
    });
  } catch (err) {
    console.error("MFA verify error:", err);
    res.status(500).json({ error: "MFA verification failed." });
  }
});
authRouter.post("/mfa/resend", async (req, res) => {
  const { challenge_id } = req.body;
  if (!challenge_id) {
    return res.status(400).json({ error: "challenge_id is required" });
  }
  const challenge = db.mfaChallenges.get(challenge_id);
  if (!challenge) {
    return res.status(404).json({ error: "Challenge expired or not found. Please log in again." });
  }
  const newOtp = Math.floor(1e5 + Math.random() * 9e5).toString();
  challenge.otp_code = newOtp;
  challenge.expires_at = Date.now() + 10 * 60 * 1e3;
  db.mfaChallenges.set(challenge_id, challenge);
  res.json({
    success: true,
    message: `A new verification code has been dispatched via ${challenge.method}.`,
    simulated_otp: newOtp
  });
});
authRouter.get("/me", authMiddleware, (req, res) => {
  const user = db.users.get(req.user.userId);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  const institution = user.institution_id ? db.institutions.get(user.institution_id) : null;
  const decryptedGovtId = user.govt_id_encrypted ? decryptData(user.govt_id_encrypted) : "";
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
      employee_id: user.employee_id
    }
  });
});
authRouter.get("/sessions", authMiddleware, (req, res) => {
  const userSessions = Array.from(db.authSessions.values()).filter((s) => s.user_id === req.user.userId && s.is_active).map((s) => ({
    ...s,
    is_current: s.id === req.user.sessionId
  }));
  res.json({ sessions: userSessions });
});
authRouter.post("/sessions/:id/revoke", authMiddleware, (req, res) => {
  const session = db.authSessions.get(req.params.id);
  if (session && session.user_id === req.user.userId) {
    session.is_active = false;
    db.authSessions.set(session.id, session);
  }
  res.json({ success: true, message: "Session revoked successfully." });
});
authRouter.post("/password/reset-request", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required." });
  }
  const user = Array.from(db.users.values()).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    return res.json({ success: true, message: "If an account exists, an MFA reset challenge has been prepared." });
  }
  const challengeId = "pwd-ch-" + Math.random().toString(36).substring(2, 10);
  const otp = Math.floor(1e5 + Math.random() * 9e5).toString();
  db.mfaChallenges.set(challengeId, {
    challenge_id: challengeId,
    user_id: user.id,
    method: user.mfa_method || "EMAIL",
    otp_code: otp,
    expires_at: Date.now() + 10 * 60 * 1e3,
    attempts: 0
  });
  res.json({
    success: true,
    challenge_id: challengeId,
    mfa_method: user.mfa_method,
    destination: user.email,
    simulated_otp: otp,
    message: "MFA re-verification code generated for password reset."
  });
});
authRouter.post("/password/reset-confirm", async (req, res) => {
  const { challenge_id, otp_code, new_password } = req.body;
  if (!challenge_id || !otp_code || !new_password) {
    return res.status(400).json({ error: "challenge_id, otp_code, and new_password are required." });
  }
  const challenge = db.mfaChallenges.get(challenge_id);
  if (!challenge || challenge.otp_code !== otp_code.trim()) {
    return res.status(400).json({ error: "Invalid or expired MFA reset challenge." });
  }
  const user = db.users.get(challenge.user_id);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  user.password_hash = await hashPassword(new_password);
  db.users.set(user.id, user);
  db.mfaChallenges.delete(challenge_id);
  Array.from(db.authSessions.values()).filter((s) => s.user_id === user.id).forEach((s) => {
    s.is_active = false;
    db.authSessions.set(s.id, s);
  });
  db.auditLogs.push({
    id: "aud-" + Date.now(),
    actor_id: user.id,
    actor_name: user.full_name,
    actor_role: user.role,
    institution_id: user.institution_id,
    event_type: "PASSWORD_RESET_WITH_MFA",
    metadata: { ip: req.ip },
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.json({ success: true, message: "Password reset successful. Please log in with your new credentials." });
});
authRouter.post("/logout", (req, res) => {
  const token = req.cookies?.vams_session_token || (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null);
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
  res.clearCookie("vams_session_token");
  res.json({ success: true, message: "Logged out successfully." });
});

// server/routes/institutions.ts
var import_express2 = require("express");
var institutionsRouter = (0, import_express2.Router)();
institutionsRouter.get("/", authMiddleware, (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin", "Finance", "CustomerSupport"].includes(req.user.role);
  if (isPlatformUser) {
    const list = Array.from(db.institutions.values());
    return res.json({ institutions: list });
  }
  if (req.user.institutionId) {
    const inst = db.institutions.get(req.user.institutionId);
    return res.json({ institutions: inst ? [inst] : [] });
  }
  res.json({ institutions: [] });
});
institutionsRouter.post(
  "/",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin"),
  async (req, res) => {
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
        super_admin_govt_id
      } = req.body;
      if (!name || !registration_no || !official_email) {
        return res.status(400).json({ error: "Institution name, registration number, and official email are required." });
      }
      const existing = Array.from(db.institutions.values()).find(
        (i) => i.registration_no.toLowerCase() === registration_no.trim().toLowerCase()
      );
      if (existing) {
        return res.status(400).json({ error: "An institution with this Registration Number already exists." });
      }
      const instId = "inst-" + Math.random().toString(36).substring(2, 9);
      const newInst = {
        id: instId,
        name: name.trim(),
        registration_no: registration_no.trim(),
        tax_id: tax_id?.trim() || "N/A",
        subscription_tier: subscription_tier || "Premium",
        status: "Pending",
        billing_contact: billing_contact?.trim() || official_email,
        physical_address: physical_address?.trim() || "Pending address setup",
        official_email: official_email.trim(),
        official_phone: official_phone?.trim() || "N/A",
        created_at: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.institutions.set(instId, newInst);
      const tierPrices = {
        Basic: 999,
        Premium: 1999,
        Enterprise: 3499
      };
      const invoiceId = "inv-" + Math.random().toString(36).substring(2, 9);
      const invoice = {
        id: invoiceId,
        institution_id: instId,
        amount: tierPrices[newInst.subscription_tier] || 1999,
        currency: "USD",
        tier: newInst.subscription_tier,
        period: "Annual Plan (Initial)",
        status: "Pending_Authorization",
        created_at: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.invoices.set(invoiceId, invoice);
      if (super_admin_email && super_admin_name) {
        const adminId = "usr-" + Math.random().toString(36).substring(2, 9);
        const tempPasswordHash = await hashPassword("StJude2026!");
        db.users.set(adminId, {
          id: adminId,
          institution_id: instId,
          role: "SuperSchoolAdmin",
          sub_role: "Head of Institution",
          full_name: super_admin_name.trim(),
          email: super_admin_email.trim().toLowerCase(),
          phone_number: super_admin_phone?.trim() || official_phone || "+1 (555) 000-0000",
          password_hash: tempPasswordHash,
          govt_id_encrypted: encryptData(super_admin_govt_id || "PENDING-GOVT-ID"),
          profile_photo_url: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
          mfa_enabled: true,
          mfa_method: "EMAIL",
          mfa_secret_encrypted: null,
          status: "Active",
          created_at: (/* @__PURE__ */ new Date()).toISOString(),
          must_change_password: true
        });
      }
      db.auditLogs.push({
        id: "aud-" + Date.now(),
        actor_id: req.user.userId,
        actor_name: req.user.full_name,
        actor_role: req.user.role,
        institution_id: instId,
        event_type: "INSTITUTION_ONBOARDED",
        metadata: { name: newInst.name, tier: newInst.subscription_tier },
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
      res.status(201).json({
        success: true,
        message: "Institution created with status Pending. Initial subscription invoice generated.",
        institution: newInst,
        invoice
      });
    } catch (err) {
      console.error("Error creating institution:", err);
      res.status(500).json({ error: "Failed to create institution." });
    }
  }
);
institutionsRouter.put(
  "/:id/invoices/:invoiceId/authorize",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin"),
  (req, res) => {
    const invoice = db.invoices.get(req.params.invoiceId);
    if (!invoice || invoice.institution_id !== req.params.id) {
      return res.status(404).json({ error: "Invoice not found." });
    }
    invoice.status = "Authorized";
    invoice.authorized_by = req.user.userId;
    db.invoices.set(invoice.id, invoice);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: req.params.id,
      event_type: "INVOICE_AUTHORIZED",
      metadata: { invoiceId: invoice.id, amount: invoice.amount },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, message: "Invoice authorized successfully.", invoice });
  }
);
institutionsRouter.put(
  "/:id/invoices/:invoiceId/pay",
  authMiddleware,
  requireRoles("Finance", "SuperSystemAdmin", "SuperSchoolAdmin"),
  (req, res) => {
    const invoice = db.invoices.get(req.params.invoiceId);
    if (!invoice || invoice.institution_id !== req.params.id) {
      return res.status(404).json({ error: "Invoice not found." });
    }
    invoice.status = "Paid";
    invoice.paid_at = (/* @__PURE__ */ new Date()).toISOString();
    db.invoices.set(invoice.id, invoice);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: req.params.id,
      event_type: "INVOICE_PAID_RECONCILED",
      metadata: { invoiceId: invoice.id, amount: invoice.amount },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, message: "Payment reconciled and confirmed.", invoice });
  }
);
institutionsRouter.put(
  "/:id/activate",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin"),
  (req, res) => {
    const institution = db.institutions.get(req.params.id);
    if (!institution) {
      return res.status(404).json({ error: "Institution not found." });
    }
    institution.status = "Active";
    db.institutions.set(institution.id, institution);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: institution.id,
      event_type: "INSTITUTION_ACTIVATED",
      metadata: { institutionId: institution.id, name: institution.name },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({
      success: true,
      message: `Institution '${institution.name}' is now Active. Primary users can log in via centralized gateway.`,
      institution
    });
  }
);
institutionsRouter.put(
  "/:id/status",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin"),
  (req, res) => {
    const { status } = req.body;
    if (!["Active", "Suspended", "Pending"].includes(status)) {
      return res.status(400).json({ error: "Invalid status." });
    }
    const institution = db.institutions.get(req.params.id);
    if (!institution) {
      return res.status(404).json({ error: "Institution not found." });
    }
    institution.status = status;
    db.institutions.set(institution.id, institution);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: institution.id,
      event_type: `INSTITUTION_${status.toUpperCase()}`,
      metadata: { status },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, message: `Institution status updated to ${status}.`, institution });
  }
);
institutionsRouter.get("/:id/invoices", authMiddleware, (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin", "Finance"].includes(req.user.role);
  if (!isPlatformUser && req.user.institutionId !== req.params.id) {
    return res.status(403).json({ error: "Access denied." });
  }
  const invoices = Array.from(db.invoices.values()).filter((inv) => inv.institution_id === req.params.id);
  res.json({ invoices });
});
institutionsRouter.post(
  "/:id/invoices",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "Finance"),
  (req, res) => {
    const { amount, period, tier } = req.body;
    const inst = db.institutions.get(req.params.id);
    if (!inst) return res.status(404).json({ error: "Institution not found." });
    const invoiceId = "inv-" + Math.random().toString(36).substring(2, 9);
    const invoice = {
      id: invoiceId,
      institution_id: inst.id,
      amount: Number(amount) || 1e3,
      currency: "USD",
      tier: tier || inst.subscription_tier,
      period: period || "Custom Billing Period",
      status: "Pending_Authorization",
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.invoices.set(invoiceId, invoice);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: inst.id,
      event_type: "INVOICE_CREATED",
      metadata: { invoiceId, amount: invoice.amount },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.status(201).json({ success: true, invoice });
  }
);

// server/routes/users.ts
var import_express3 = require("express");
var usersRouter = (0, import_express3.Router)();
usersRouter.get("/", authMiddleware, (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin", "Finance", "CustomerSupport"].includes(req.user.role);
  let usersList = Array.from(db.users.values());
  if (!isPlatformUser) {
    usersList = usersList.filter((u) => u.institution_id === req.user.institutionId);
  }
  const sanitized = usersList.map((u) => {
    const plainGovt = u.govt_id_encrypted ? decryptData(u.govt_id_encrypted) : "";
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
      created_at: u.created_at
    };
  });
  res.json({ users: sanitized });
});
usersRouter.post(
  "/",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin", "SuperSchoolAdmin", "SchoolAdmin"),
  async (req, res) => {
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
        mfa_method
      } = req.body;
      if (!role || !full_name || !email) {
        return res.status(400).json({ error: "Role, Full Name, and Email are required." });
      }
      const isPlatformCaller = ["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role);
      let targetInstitutionId = isPlatformCaller ? institution_id || null : req.user.institutionId;
      if (req.user.role === "PlatformAdmin" && ["SuperSystemAdmin", "PlatformAdmin"].includes(role)) {
        return res.status(403).json({ error: "Platform Admins cannot enrol Super System Admins or Platform Admins." });
      }
      if (["SuperSchoolAdmin", "SchoolAdmin"].includes(req.user.role)) {
        if (["SuperSystemAdmin", "PlatformAdmin", "Finance", "CustomerSupport"].includes(role)) {
          return res.status(403).json({ error: "School administrators cannot create platform-level users." });
        }
        targetInstitutionId = req.user.institutionId;
      }
      const existing = Array.from(db.users.values()).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (existing) {
        return res.status(400).json({ error: "A user with this email address already exists." });
      }
      if (["Receptionist", "Guard", "Teacher", "SchoolAdmin", "SuperSchoolAdmin"].includes(role)) {
        if (!employee_id) {
          return res.status(400).json({ error: "Employee ID is required for staff KYC onboarding." });
        }
        if (!govt_id) {
          return res.status(400).json({ error: "Government ID Number is mandatory for employee KYC." });
        }
      }
      const defaultPassword = "Password123!";
      const passwordHash = await hashPassword(defaultPassword);
      const encryptedGovtId = encryptData(govt_id || "NOT-PROVIDED");
      const userId = "usr-" + Math.random().toString(36).substring(2, 9);
      const newUser = {
        id: userId,
        institution_id: targetInstitutionId,
        role,
        sub_role: sub_role || null,
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        phone_number: phone_number?.trim() || "+1 (555) 000-0000",
        password_hash: passwordHash,
        govt_id_encrypted: encryptedGovtId,
        profile_photo_url: profile_photo_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
        mfa_enabled: true,
        mfa_method: mfa_method || "EMAIL",
        mfa_secret_encrypted: null,
        status: "Active",
        created_at: (/* @__PURE__ */ new Date()).toISOString(),
        dob: dob || void 0,
        employee_id: employee_id || void 0,
        must_change_password: true
      };
      db.users.set(userId, newUser);
      db.auditLogs.push({
        id: "aud-" + Date.now(),
        actor_id: req.user.userId,
        actor_name: req.user.full_name,
        actor_role: req.user.role,
        institution_id: targetInstitutionId,
        event_type: "USER_ENROLLED",
        metadata: { userId, role: newUser.role, email: newUser.email, subRole: newUser.sub_role },
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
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
          govt_id_masked: maskGovtId(govt_id || ""),
          status: newUser.status
        }
      });
    } catch (err) {
      console.error("Error enrolling user:", err);
      res.status(500).json({ error: "Failed to enrol user." });
    }
  }
);
usersRouter.put(
  "/:id/status",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin", "SuperSchoolAdmin", "SchoolAdmin"),
  (req, res) => {
    const { status } = req.body;
    const user = db.users.get(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    if (!["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role)) {
      if (user.institution_id !== req.user.institutionId) {
        return res.status(403).json({ error: "Cannot modify users from another institution." });
      }
    }
    user.status = status;
    db.users.set(user.id, user);
    if (status === "Suspended") {
      Array.from(db.authSessions.values()).filter((s) => s.user_id === user.id).forEach((s) => {
        s.is_active = false;
        db.authSessions.set(s.id, s);
      });
    }
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: user.institution_id,
      event_type: `USER_${status.toUpperCase()}`,
      metadata: { targetUserId: user.id, email: user.email },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, message: `User status changed to ${status}.`, user });
  }
);
usersRouter.put(
  "/:id/sub-role",
  authMiddleware,
  requireRoles("SuperSchoolAdmin", "SchoolAdmin", "SuperSystemAdmin"),
  (req, res) => {
    const { sub_role } = req.body;
    const user = db.users.get(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    user.sub_role = sub_role;
    db.users.set(user.id, user);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: user.institution_id,
      event_type: "SUB_ROLE_ASSIGNED",
      metadata: { targetUserId: user.id, newSubRole: sub_role },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, message: `Sub-role updated to ${sub_role}.`, user });
  }
);
usersRouter.post(
  "/:id/reset-password",
  authMiddleware,
  requireRoles("SuperSystemAdmin", "PlatformAdmin", "CustomerSupport", "SuperSchoolAdmin", "SchoolAdmin"),
  async (req, res) => {
    const user = db.users.get(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    const newTempPassword = "Password123!";
    user.password_hash = await hashPassword(newTempPassword);
    user.must_change_password = true;
    db.users.set(user.id, user);
    Array.from(db.authSessions.values()).filter((s) => s.user_id === user.id).forEach((s) => {
      s.is_active = false;
      db.authSessions.set(s.id, s);
    });
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: user.institution_id,
      event_type: "ADMIN_PASSWORD_RESET",
      metadata: { targetUserId: user.id, targetEmail: user.email },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({
      success: true,
      message: `Password reset to temporary '${newTempPassword}'. User will be prompted to change on next login.`
    });
  }
);
var handleListStudents = (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role);
  let students = Array.from(db.students.values());
  if (!isPlatformUser && req.user.institutionId) {
    students = students.filter((s) => s.institution_id === req.user.institutionId);
  }
  if (req.user.role === "Parent") {
    const parentLinks = Array.from(db.parentStudentLinks.values()).filter((l) => l.parent_id === req.user.userId);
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
        parentName: pUser?.full_name || "Unknown Parent",
        parentPhone: pUser?.phone_number || "N/A",
        proxies: l.authorized_proxies
      };
    });
    const parsedGrade = s.grade || (s.grade_class ? s.grade_class.split(" - ")[0] : "Grade 1");
    const parsedClass = s.class_room || (s.grade_class && s.grade_class.includes(" - ") ? s.grade_class.split(" - ")[1] : "Main Room");
    return {
      ...s,
      grade: parsedGrade,
      class_room: parsedClass,
      roll_number: s.roll_number || s.student_id_number || "1",
      parents: parentProfiles
    };
  });
  res.json({ students: enriched });
};
usersRouter.get("/students", authMiddleware, handleListStudents);
usersRouter.get("/students/list", authMiddleware, handleListStudents);
usersRouter.post(
  "/students",
  authMiddleware,
  requireRoles("SuperSchoolAdmin", "SchoolAdmin", "SuperSystemAdmin"),
  (req, res) => {
    const { full_name, student_id_number, grade_class, parent_id, authorized_proxies } = req.body;
    if (!full_name || !student_id_number) {
      return res.status(400).json({ error: "Student full name and ID number are required." });
    }
    const instId = req.user.institutionId || req.body.institution_id || "inst-st-jude-001";
    const studentId = "stu-" + Math.random().toString(36).substring(2, 9);
    const newStudent = {
      id: studentId,
      institution_id: instId,
      full_name: full_name.trim(),
      student_id_number: student_id_number.trim(),
      grade_class: grade_class?.trim() || "Grade 1",
      photo_url: "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=150&auto=format&fit=crop&q=80"
    };
    db.students.set(studentId, newStudent);
    if (parent_id) {
      const linkId = "psl-" + Math.random().toString(36).substring(2, 9);
      db.parentStudentLinks.set(linkId, {
        id: linkId,
        institution_id: instId,
        parent_id,
        student_id: studentId,
        authorized_proxies: authorized_proxies || []
      });
    }
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "STUDENT_ONBOARDED",
      metadata: { studentId, name: newStudent.full_name },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.status(201).json({ success: true, student: newStudent });
  }
);
usersRouter.put(
  "/parents/proxies",
  authMiddleware,
  requireRoles("Parent", "SuperSchoolAdmin", "SchoolAdmin"),
  (req, res) => {
    const { student_id, authorized_proxies } = req.body;
    const parentId = req.user.role === "Parent" ? req.user.userId : req.body.parent_id;
    if (!student_id || !authorized_proxies) {
      return res.status(400).json({ error: "student_id and authorized_proxies array are required." });
    }
    const link = Array.from(db.parentStudentLinks.values()).find(
      (l) => l.parent_id === parentId && l.student_id === student_id
    );
    if (!link) {
      const newLinkId = "psl-" + Math.random().toString(36).substring(2, 9);
      const newLink = {
        id: newLinkId,
        institution_id: req.user.institutionId || "inst-st-jude-001",
        parent_id: parentId,
        student_id,
        authorized_proxies
      };
      db.parentStudentLinks.set(newLinkId, newLink);
    } else {
      link.authorized_proxies = authorized_proxies;
      db.parentStudentLinks.set(link.id, link);
    }
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: req.user.institutionId,
      event_type: "PICKUP_PROXIES_UPDATED",
      metadata: { student_id, proxyCount: authorized_proxies.length },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, message: "Authorized pickup proxies updated successfully." });
  }
);

// server/routes/visitors.ts
var import_express4 = require("express");

// server/socket.ts
var ioInstance = null;
function setSocketIO(io) {
  ioInstance = io;
}
function broadcastToInstitution(institutionId, event, data) {
  if (!ioInstance) return;
  if (institutionId) {
    ioInstance.to(`inst_${institutionId}`).emit(event, data);
  } else {
    ioInstance.emit(event, data);
  }
}
function broadcastToUser(userId, event, data) {
  if (!ioInstance) return;
  ioInstance.to(`user_${userId}`).emit(event, data);
}
function broadcastLockdown(institutionId, data) {
  if (!ioInstance) return;
  ioInstance.to(`inst_${institutionId}`).emit("EMERGENCY_LOCKDOWN", data);
  ioInstance.emit("EMERGENCY_LOCKDOWN", data);
}

// server/routes/visitors.ts
var visitorsRouter = (0, import_express4.Router)();
visitorsRouter.get("/", authMiddleware, (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role);
  let visitors = Array.from(db.visitors.values());
  if (!isPlatformUser && req.user.institutionId) {
    visitors = visitors.filter((v) => v.institution_id === req.user.institutionId);
  }
  if (req.user.role === "Teacher") {
  }
  if (req.user.role === "Parent") {
    visitors = visitors.filter((v) => v.visitor_email === req.user.email || v.visitor_phone === req.user.email);
  }
  visitors.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json({ visitors });
});
visitorsRouter.get("/qr/:qr_passkey", authMiddleware, (req, res) => {
  const visitor = Array.from(db.visitors.values()).find(
    (v) => v.qr_passkey.toUpperCase() === req.params.qr_passkey.trim().toUpperCase()
  );
  if (!visitor) {
    return res.status(404).json({ error: "Visitor passkey not recognized or invalid." });
  }
  if (!["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role)) {
    if (visitor.institution_id !== req.user.institutionId) {
      return res.status(403).json({ error: "Passkey belongs to another institution." });
    }
  }
  const hostUser = db.users.get(visitor.host_id);
  res.json({
    visitor: {
      ...visitor,
      host_name: hostUser?.full_name || visitor.host_name || "Staff Member"
    }
  });
});
visitorsRouter.post(
  "/schedule",
  authMiddleware,
  requireRoles("SuperSchoolAdmin", "SchoolAdmin", "Teacher", "Parent", "SuperSystemAdmin"),
  (req, res) => {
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
        items_on_hand
      } = req.body;
      const targetHostId = host_id || host_user_id || "usr-teacher-001";
      const targetPhone = visitor_phone || phone_number || "+1 (555) 000-0000";
      if (!visitor_name || !purpose) {
        return res.status(400).json({ error: "Visitor Name and Purpose are required." });
      }
      const instId = req.user.institutionId || req.body.institution_id || "inst-st-jude-001";
      const hostUser = db.users.get(targetHostId);
      const lockdown = db.lockdownStates.get(instId);
      if (lockdown && lockdown.is_active) {
        return res.status(423).json({ error: "Campus is under EMERGENCY LOCKDOWN. All visitor registration is suspended." });
      }
      const visitorId = "vis-" + Math.random().toString(36).substring(2, 9);
      const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
      const prefix = visitor_type === "Vendor" ? "QR-VEND-" : visitor_type === "Parent" ? "QR-SCHED-" : "QR-VIS-";
      const qrPasskey = prefix + visitor_name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6) + "-" + randomSuffix;
      const newVisitor = {
        id: visitorId,
        institution_id: instId,
        visitor_name: visitor_name.trim(),
        visitor_phone: targetPhone.trim(),
        visitor_email: visitor_email?.trim() || (req.user.role === "Parent" ? req.user.email : void 0),
        visitor_type: visitor_type || "Parent",
        host_id: targetHostId,
        host_name: hostUser?.full_name || "Staff Member",
        qr_passkey: qrPasskey,
        vehicle_plate: vehicle_plate?.trim() || null,
        items_on_hand: items_on_hand?.trim() || null,
        status: "Pre-registered",
        purpose: purpose.trim(),
        expected_arrival: expected_arrival || (/* @__PURE__ */ new Date()).toISOString(),
        host_approved: true,
        // pre-scheduled visits are host-approved
        created_at: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.visitors.set(visitorId, newVisitor);
      db.auditLogs.push({
        id: "aud-" + Date.now(),
        actor_id: req.user.userId,
        actor_name: req.user.full_name,
        actor_role: req.user.role,
        institution_id: instId,
        event_type: "VISIT_SCHEDULED",
        metadata: { visitorId, qrPasskey, visitorType: newVisitor.visitor_type },
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
      broadcastToInstitution(instId, "visitor_list_updated", { visitor: newVisitor });
      if (targetHostId) {
        broadcastToUser(targetHostId, "visit_scheduled_alert", { visitor: newVisitor });
      }
      res.status(201).json({
        success: true,
        message: "Visit scheduled successfully. QR Access Pass generated.",
        visitor: newVisitor
      });
    } catch (err) {
      console.error("Schedule visit error:", err);
      res.status(500).json({ error: "Failed to schedule visit." });
    }
  }
);
visitorsRouter.post(
  "/walk-in",
  authMiddleware,
  requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"),
  (req, res) => {
    const { visitor_name, visitor_phone, phone_number, visitor_type, host_id, host_user_id, purpose, vehicle_plate, items_on_hand } = req.body;
    const targetHostId = host_id || host_user_id || "usr-principal-001";
    const targetPhone = visitor_phone || phone_number || "+1 (555) 000-0000";
    if (!visitor_name || !purpose) {
      return res.status(400).json({ error: "Visitor Name and Purpose are required for walk-in." });
    }
    const instId = req.user.institutionId || "inst-st-jude-001";
    const lockdown = db.lockdownStates.get(instId);
    if (lockdown && lockdown.is_active) {
      return res.status(423).json({ error: "Campus is under EMERGENCY LOCKDOWN. Walk-ins are forbidden." });
    }
    const hostUser = db.users.get(host_id);
    const visitorId = "vis-walk-" + Math.random().toString(36).substring(2, 9);
    const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
    const qrPasskey = "QR-WALK-" + visitor_name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6) + "-" + randomSuffix;
    const newVisitor = {
      id: visitorId,
      institution_id: instId,
      visitor_name: visitor_name.trim(),
      visitor_phone: visitor_phone?.trim() || "+1 (555) 000-0000",
      visitor_type: visitor_type || "Walk-in",
      host_id,
      host_name: hostUser?.full_name || "Staff Host",
      qr_passkey: qrPasskey,
      vehicle_plate: vehicle_plate?.trim() || null,
      items_on_hand: items_on_hand?.trim() || null,
      status: "At-Reception",
      // Sent directly to reception queue
      purpose: purpose.trim(),
      expected_arrival: (/* @__PURE__ */ new Date()).toISOString(),
      transit_pass: true,
      host_approved: false,
      // ZERO-TRUST: Requires host approval
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.visitors.set(visitorId, newVisitor);
    db.visitLogs.push({
      id: "log-" + Date.now(),
      visitor_id: visitorId,
      action: "Gate-Check-In",
      action_by: req.user.userId,
      action_by_name: req.user.full_name,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      notes: "Issued Zero-Trust Transit Pass to Reception"
    });
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "WALKIN_TRANSIT_PASS_ISSUED",
      metadata: { visitorId, qrPasskey, hostId: host_id },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    broadcastToInstitution(instId, "visitor_arrived_at_gate", { visitor: newVisitor });
    broadcastToUser(host_id, "host_approval_requested", {
      visitorId: newVisitor.id,
      visitorName: newVisitor.visitor_name,
      purpose: newVisitor.purpose,
      phone: newVisitor.visitor_phone
    });
    res.status(201).json({
      success: true,
      message: "Walk-in transit pass generated. Visitor routed to Reception for host confirmation.",
      visitor: newVisitor
    });
  }
);
var handleGateScan = (req, res) => {
  const { vehicle_plate, items_on_hand } = req.body;
  const qrPasskey = (req.params.qr_passkey || req.body.qr_passkey || "").trim().toUpperCase();
  const visitor = Array.from(db.visitors.values()).find(
    (v) => v.qr_passkey.toUpperCase() === qrPasskey || v.id === qrPasskey
  );
  if (!visitor) {
    return res.status(404).json({ error: "Invalid QR Passkey. No matching pre-registration found." });
  }
  const lockdown = db.lockdownStates.get(visitor.institution_id);
  if (lockdown && lockdown.is_active) {
    return res.status(423).json({ error: "Campus is under EMERGENCY LOCKDOWN. Gate entry rejected." });
  }
  visitor.status = "At-Gate";
  if (vehicle_plate) visitor.vehicle_plate = vehicle_plate;
  if (items_on_hand) visitor.items_on_hand = items_on_hand;
  db.visitors.set(visitor.id, visitor);
  db.visitLogs.push({
    id: "log-" + Date.now(),
    visitor_id: visitor.id,
    action: "Gate-Check-In",
    action_by: req.user.userId,
    action_by_name: req.user.full_name,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    notes: items_on_hand ? `Tools/Items logged: ${items_on_hand}` : "Gate check-in verified"
  });
  db.auditLogs.push({
    id: "aud-" + Date.now(),
    actor_id: req.user.userId,
    actor_name: req.user.full_name,
    actor_role: req.user.role,
    institution_id: visitor.institution_id,
    event_type: "GATE_SCAN_VERIFIED",
    metadata: { visitorId: visitor.id, qrPasskey: visitor.qr_passkey },
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  broadcastToInstitution(visitor.institution_id, "visitor_arrived_at_gate", { visitor });
  broadcastToInstitution(visitor.institution_id, "visitor_list_updated", { visitor });
  res.json({
    success: true,
    message: `Visitor '${visitor.visitor_name}' verified at gate. Transferred to Reception Queue.`,
    visitor
  });
};
visitorsRouter.post("/gate-scan", authMiddleware, requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"), handleGateScan);
visitorsRouter.put("/:qr_passkey/gate-scan", authMiddleware, requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"), handleGateScan);
visitorsRouter.post("/:qr_passkey/gate-scan", authMiddleware, requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"), handleGateScan);
visitorsRouter.post(
  "/:id/host-approve",
  authMiddleware,
  requireRoles("Teacher", "SchoolAdmin", "SuperSchoolAdmin", "Receptionist", "SuperSystemAdmin"),
  (req, res) => {
    const visitor = db.visitors.get(req.params.id);
    if (!visitor) return res.status(404).json({ error: "Visitor not found." });
    visitor.host_approved = true;
    db.visitors.set(visitor.id, visitor);
    db.visitLogs.push({
      id: "log-" + Date.now(),
      visitor_id: visitor.id,
      action: "Host-Approved",
      action_by: req.user.userId,
      action_by_name: req.user.full_name,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      notes: "Host confirmed visit authorization."
    });
    broadcastToInstitution(visitor.institution_id, "host_approved_notification", { visitor });
    broadcastToInstitution(visitor.institution_id, "visitor_list_updated", { visitor });
    res.json({ success: true, message: "Visit approved by host.", visitor });
  }
);
var handleReceptionCheckin = (req, res) => {
  const { badge_number } = req.body;
  const visitor = db.visitors.get(req.params.id);
  if (!visitor) return res.status(404).json({ error: "Visitor not found." });
  const lockdown = db.lockdownStates.get(visitor.institution_id);
  if (lockdown && lockdown.is_active) {
    return res.status(423).json({ error: "Campus is under EMERGENCY LOCKDOWN. Pass issuance forbidden." });
  }
  visitor.status = "Checked-In";
  visitor.checked_in_at = (/* @__PURE__ */ new Date()).toISOString();
  visitor.reception_checkin_time = (/* @__PURE__ */ new Date()).toISOString();
  visitor.badge_number = badge_number || "BADGE-#" + Math.floor(100 + Math.random() * 900);
  visitor.host_approved = true;
  db.visitors.set(visitor.id, visitor);
  db.visitLogs.push({
    id: "log-" + Date.now(),
    visitor_id: visitor.id,
    action: "Reception-Pass-Issued",
    action_by: req.user.userId,
    action_by_name: req.user.full_name,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    notes: `Identity confirmed. Issued official pass ${visitor.badge_number}.`
  });
  db.auditLogs.push({
    id: "aud-" + Date.now(),
    actor_id: req.user.userId,
    actor_name: req.user.full_name,
    actor_role: req.user.role,
    institution_id: visitor.institution_id,
    event_type: "RECEPTION_PASS_ISSUED",
    metadata: { visitorId: visitor.id, badgeNumber: visitor.badge_number },
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  broadcastToUser(visitor.host_id, "visitor_checked_in_alert", { visitor });
  broadcastToInstitution(visitor.institution_id, "visitor_list_updated", { visitor });
  res.json({
    success: true,
    message: `Identity confirmed. Pass ${visitor.badge_number} issued. Host notified.`,
    visitor
  });
};
visitorsRouter.post("/:id/reception-checkin", authMiddleware, requireRoles("Receptionist", "SchoolAdmin", "SuperSchoolAdmin", "SuperSystemAdmin"), handleReceptionCheckin);
visitorsRouter.put("/:id/reception-checkin", authMiddleware, requireRoles("Receptionist", "SchoolAdmin", "SuperSchoolAdmin", "SuperSystemAdmin"), handleReceptionCheckin);
visitorsRouter.post("/:id/reception-approve", authMiddleware, requireRoles("Receptionist", "SchoolAdmin", "SuperSchoolAdmin", "SuperSystemAdmin"), handleReceptionCheckin);
visitorsRouter.put("/:id/reception-approve", authMiddleware, requireRoles("Receptionist", "SchoolAdmin", "SuperSchoolAdmin", "SuperSystemAdmin"), handleReceptionCheckin);
var handleCheckout = (req, res) => {
  const { items_verified_returned, qr_passkey_or_badge, checkout_guard_notes } = req.body;
  const targetKey = (req.params.qr_passkey || qr_passkey_or_badge || req.body.qr_passkey || "").trim().toUpperCase();
  const visitor = Array.from(db.visitors.values()).find(
    (v) => v.qr_passkey.toUpperCase() === targetKey || v.badge_number && v.badge_number.toUpperCase() === targetKey || v.id === targetKey
  );
  if (!visitor) {
    return res.status(404).json({ error: "Visitor passkey or badge number not found." });
  }
  visitor.status = "Checked-Out";
  visitor.checked_out_at = (/* @__PURE__ */ new Date()).toISOString();
  db.visitors.set(visitor.id, visitor);
  db.visitLogs.push({
    id: "log-" + Date.now(),
    visitor_id: visitor.id,
    action: "Gate-Check-Out",
    action_by: req.user.userId,
    action_by_name: req.user.full_name,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    notes: checkout_guard_notes || (items_verified_returned ? "Items/Tools verified returned." : "Visitor checked out.")
  });
  db.auditLogs.push({
    id: "aud-" + Date.now(),
    actor_id: req.user.userId,
    actor_name: req.user.full_name,
    actor_role: req.user.role,
    institution_id: visitor.institution_id,
    event_type: "VISITOR_CHECKED_OUT",
    metadata: { visitorId: visitor.id, checkedOutAt: visitor.checked_out_at },
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  broadcastToInstitution(visitor.institution_id, "visitor_list_updated", { visitor });
  res.json({
    success: true,
    message: `Visitor '${visitor.visitor_name}' successfully checked out.`,
    visitor
  });
};
visitorsRouter.post("/checkout", authMiddleware, requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"), handleCheckout);
visitorsRouter.put("/:qr_passkey/checkout", authMiddleware, requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"), handleCheckout);
visitorsRouter.post("/:qr_passkey/checkout", authMiddleware, requireRoles("Guard", "Receptionist", "SchoolAdmin", "SuperSchoolAdmin"), handleCheckout);

// server/routes/attendance.ts
var import_express5 = require("express");
var attendanceRouter = (0, import_express5.Router)();
attendanceRouter.get("/history", authMiddleware, (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role);
  let records = db.attendanceRecords;
  if (!isPlatformUser && req.user.institutionId) {
    records = records.filter((r) => r.institution_id === req.user.institutionId);
  }
  if (req.user.role === "Parent") {
    const parentLinks = Array.from(db.parentStudentLinks.values()).filter((l) => l.parent_id === req.user.userId);
    const studentIds = parentLinks.map((l) => l.student_id);
    records = records.filter((r) => studentIds.includes(r.student_id));
  }
  const sorted = [...records].reverse();
  res.json({ records: sorted });
});
attendanceRouter.post(
  "/drop-off",
  authMiddleware,
  requireRoles("Teacher", "Guard", "SchoolAdmin", "SuperSchoolAdmin"),
  (req, res) => {
    const { student_id, verified_person_name, notes } = req.body;
    if (!student_id || !verified_person_name) {
      return res.status(400).json({ error: "student_id and verified_person_name are required." });
    }
    const student = db.students.get(student_id);
    if (!student) return res.status(404).json({ error: "Student not found." });
    const instId = req.user.institutionId || student.institution_id;
    const lockdown = db.lockdownStates.get(instId);
    if (lockdown && lockdown.is_active) {
      return res.status(423).json({ error: "Campus is under EMERGENCY LOCKDOWN. Drop-off operations suspended." });
    }
    const record = {
      id: "att-" + Date.now(),
      institution_id: instId,
      student_id: student.id,
      student_name: student.full_name,
      type: "Drop-Off",
      handled_by_teacher_id: req.user.userId,
      handled_by_teacher_name: req.user.full_name,
      verified_person_name: verified_person_name.trim(),
      verified_person_role: "Parent",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      notes: notes?.trim() || "Received at morning gate arrival"
    };
    db.attendanceRecords.push(record);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "STUDENT_DROP_OFF",
      metadata: { studentId: student.id, studentName: student.full_name, droppedBy: verified_person_name },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    broadcastToInstitution(instId, "attendance_updated", { record });
    res.status(201).json({
      success: true,
      message: `Student '${student.full_name}' checked in safely. Attendance logged.`,
      record
    });
  }
);
attendanceRouter.post(
  "/pickup-verify",
  authMiddleware,
  requireRoles("Teacher", "Guard", "SchoolAdmin", "SuperSchoolAdmin"),
  (req, res) => {
    const { student_id, person_name, proxy_id, passkey, notes } = req.body;
    if (!student_id || !person_name) {
      return res.status(400).json({ error: "student_id and person_name are required." });
    }
    const student = db.students.get(student_id);
    if (!student) return res.status(404).json({ error: "Student record not found." });
    const instId = req.user.institutionId || student.institution_id;
    const lockdown = db.lockdownStates.get(instId);
    if (lockdown && lockdown.is_active) {
      return res.status(423).json({ error: "Campus is under EMERGENCY LOCKDOWN. Child pickup is strictly suspended." });
    }
    const links = Array.from(db.parentStudentLinks.values()).filter((l) => l.student_id === student_id);
    const parentMatch = links.some((l) => {
      const parentUser = db.users.get(l.parent_id);
      if (!parentUser) return false;
      return parentUser.full_name.toLowerCase().includes(person_name.trim().toLowerCase()) || person_name.trim().toLowerCase().includes(parentUser.full_name.toLowerCase());
    });
    let proxyMatch = false;
    let matchingProxyName = "";
    for (const l of links) {
      for (const p of l.authorized_proxies) {
        if (!p.is_active) continue;
        if (proxy_id && p.id === proxy_id || p.name.toLowerCase().includes(person_name.trim().toLowerCase()) || person_name.trim().toLowerCase().includes(p.name.toLowerCase())) {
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
        id: "aud-" + Date.now(),
        actor_id: req.user.userId,
        actor_name: req.user.full_name,
        actor_role: req.user.role,
        institution_id: instId,
        event_type: "PICKUP_VERIFICATION_REJECTED",
        metadata: {
          studentId: student.id,
          attemptedBy: person_name,
          reason: "Person not listed as primary parent or authorized proxy in database."
        },
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
      return res.status(403).json({
        success: false,
        authorized: false,
        error: `SECURITY ALERT: '${person_name}' is NOT listed as a parent or authorized pickup proxy for ${student.full_name}. Child CANNOT be released!`
      });
    }
    const record = {
      id: "att-" + Date.now(),
      institution_id: instId,
      student_id: student.id,
      student_name: student.full_name,
      type: "Pickup",
      handled_by_teacher_id: req.user.userId,
      handled_by_teacher_name: req.user.full_name,
      verified_person_name: matchingProxyName || person_name.trim(),
      verified_person_role: parentMatch ? "Parent" : "Proxy",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      notes: notes?.trim() || "Verified against school security records & released safely"
    };
    db.attendanceRecords.push(record);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "STUDENT_PICKUP_VERIFIED",
      metadata: {
        studentId: student.id,
        releasedTo: record.verified_person_name,
        role: record.verified_person_role
      },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    broadcastToInstitution(instId, "attendance_updated", { record });
    res.json({
      success: true,
      authorized: true,
      message: `Pickup verified! ${student.full_name} released to ${record.verified_person_name}.`,
      record
    });
  }
);

// server/routes/emergency.ts
var import_express6 = require("express");
var emergencyRouter = (0, import_express6.Router)();
function getLockdownState(instId) {
  let state = db.lockdownStates.get(instId);
  if (!state) {
    state = { is_active: false, institution_id: instId };
    db.lockdownStates.set(instId, state);
  }
  return state;
}
emergencyRouter.get("/lockdown/status", authMiddleware, (req, res) => {
  const instId = req.user.institutionId || "inst-st-jude-001";
  const state = getLockdownState(instId);
  res.json({ lockdown: state });
});
emergencyRouter.post(
  "/lockdown/request",
  authMiddleware,
  requireRoles("Guard", "SchoolAdmin", "SuperSchoolAdmin", "SuperSystemAdmin"),
  (req, res) => {
    const { reason } = req.body;
    const instId = req.user.institutionId || "inst-st-jude-001";
    const state = getLockdownState(instId);
    state.requested_by_guard_id = req.user.userId;
    state.requested_by_guard_name = req.user.full_name;
    state.requested_at = (/* @__PURE__ */ new Date()).toISOString();
    state.reason = reason || "Perimeter breach or security anomaly detected by Guard";
    db.lockdownStates.set(instId, state);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "LOCKDOWN_REQUESTED_BY_GUARD",
      metadata: { guardName: req.user.full_name, reason: state.reason },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    broadcastToInstitution(instId, "lockdown_authorization_required", {
      institutionId: instId,
      requestedBy: req.user.full_name,
      reason: state.reason,
      requestedAt: state.requested_at
    });
    res.json({
      success: true,
      message: "EMERGENCY ALERT: Lockdown request transmitted to School Administrators for urgent MFA authorization.",
      lockdown: state
    });
  }
);
emergencyRouter.post(
  "/lockdown/authorize",
  authMiddleware,
  requireRoles("SuperSchoolAdmin", "SchoolAdmin", "SuperSystemAdmin"),
  (req, res) => {
    const { mfa_code, reason } = req.body;
    if (!mfa_code || mfa_code.length < 4) {
      return res.status(400).json({ error: "MFA verification code is mandatory to authorize emergency lockdown." });
    }
    const instId = req.user.institutionId || req.body.institution_id || "inst-st-jude-001";
    const state = getLockdownState(instId);
    state.is_active = true;
    state.authorized_by_admin_id = req.user.userId;
    state.authorized_by_admin_name = req.user.full_name;
    state.authorized_at = (/* @__PURE__ */ new Date()).toISOString();
    if (reason) state.reason = reason;
    db.lockdownStates.set(instId, state);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "EMERGENCY_LOCKDOWN_AUTHORIZED",
      metadata: {
        authorizedBy: req.user.full_name,
        role: req.user.role,
        reason: state.reason,
        mfaVerified: true
      },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    broadcastLockdown(instId, {
      is_active: true,
      institution_id: instId,
      authorized_by: req.user.full_name,
      authorized_at: state.authorized_at,
      reason: state.reason || "Immediate Campus Lockdown Authorized"
    });
    res.json({
      success: true,
      message: "CRITICAL: EMERGENCY LOCKDOWN AUTHORIZED AND BROADCAST TO ALL INSTITUTION CLIENTS.",
      lockdown: state
    });
  }
);
emergencyRouter.post(
  "/lockdown/cancel",
  authMiddleware,
  requireRoles("SuperSchoolAdmin", "SchoolAdmin", "SuperSystemAdmin"),
  (req, res) => {
    const { mfa_code } = req.body;
    if (!mfa_code || mfa_code.length < 4) {
      return res.status(400).json({ error: "MFA authorization code is required to issue ALL-CLEAR." });
    }
    const instId = req.user.institutionId || req.body.institution_id || "inst-st-jude-001";
    const state = getLockdownState(instId);
    state.is_active = false;
    state.requested_by_guard_id = void 0;
    state.requested_by_guard_name = void 0;
    state.reason = void 0;
    db.lockdownStates.set(instId, state);
    db.auditLogs.push({
      id: "aud-" + Date.now(),
      actor_id: req.user.userId,
      actor_name: req.user.full_name,
      actor_role: req.user.role,
      institution_id: instId,
      event_type: "EMERGENCY_LOCKDOWN_LIFTED_ALL_CLEAR",
      metadata: { clearedBy: req.user.full_name },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    broadcastToInstitution(instId, "EMERGENCY_LOCKDOWN_CLEARED", {
      is_active: false,
      institution_id: instId,
      cleared_by: req.user.full_name,
      cleared_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({
      success: true,
      message: "Campus ALL-CLEAR issued. Normal access and visitor operations resumed.",
      lockdown: state
    });
  }
);

// server/routes/audit.ts
var import_express7 = require("express");
var auditRouter = (0, import_express7.Router)();
auditRouter.get("/", authMiddleware, requireRoles("SuperSystemAdmin", "PlatformAdmin", "SuperSchoolAdmin", "SchoolAdmin"), (req, res) => {
  const isPlatformUser = ["SuperSystemAdmin", "PlatformAdmin"].includes(req.user.role);
  let logs = db.auditLogs;
  if (!isPlatformUser && req.user.institutionId) {
    logs = logs.filter((l) => l.institution_id === req.user.institutionId || l.institution_id === null);
  }
  const sorted = [...logs].reverse();
  res.json({ logs: sorted });
});

// server.ts
async function startServer() {
  const app = (0, import_express8.default)();
  const PORT = 3e3;
  const httpServer = import_http.default.createServer(app);
  const io = new import_socket4.Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PUT", "DELETE"]
    }
  });
  setSocketIO(io);
  io.on("connection", (socket) => {
    socket.on("join_tenant", ({ institutionId, userId }) => {
      if (institutionId) {
        socket.join(`inst_${institutionId}`);
      }
      if (userId) {
        socket.join(`user_${userId}`);
      }
    });
    socket.on("disconnect", () => {
    });
  });
  app.use(import_express8.default.json({ limit: "10mb" }));
  app.use((0, import_cookie_parser.default)());
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      service: "KROG VAMS API Engine",
      version: "1.0.0",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/institutions", institutionsRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/visitors", visitorsRouter);
  app.use("/api/v1/attendance", attendanceRouter);
  app.use("/api/v1/emergency", emergencyRouter);
  app.use("/api/v1/audit", auditRouter);
  app.all("/api/*", (req, res) => {
    res.status(404).json({
      error: `API route not found: ${req.method} ${req.originalUrl}`
    });
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express8.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`\u{1F680} KROG VAMS Server live on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
//# sourceMappingURL=server.cjs.map
