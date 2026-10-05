import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { User, Student, Visitor, AuditLog, RoleType } from '../../types';
import * as apiClient from '../../lib/api-client';
import {
  Users,
  GraduationCap,
  UserCheck,
  ShieldAlert,
  Plus,
  Lock,
  KeyRound,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Shield,
  Clock,
  Building2,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5225';

export const SchoolAdminEngine: React.FC = () => {
  const { user, token } = useAuth();
  const { lockdown, authorizeLockdown } = useSocket();

  const [activeTab, setActiveTab] = useState<'overview' | 'staff' | 'students' | 'visitors' | 'emergency' | 'audit'>('overview');

  const [staffList, setStaffList] = useState<User[]>([]);
  const [studentsList, setStudentsList] = useState<Student[]>([]);
  const [visitorsList, setVisitorsList] = useState<Visitor[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Modals
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showLockdownModal, setShowLockdownModal] = useState(false);

  // Staff Enrolment Form State
  const [staffForm, setStaffForm] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    role: 'Teacher' as RoleType,
    sub_role: 'Class Teacher',
    employee_id: '',
    govt_id: '',
    mfa_method: 'EMAIL' as 'SMS' | 'EMAIL' | 'TOTP',
    temporary_password: 'Password123!',
  });

  // Student Enrolment Form State
  const [studentForm, setStudentForm] = useState({
    full_name: '',
    grade: 'Grade 4',
    class_room: 'Room 402',
    roll_number: 'R-409',
    parent_name: 'David Vance',
    parent_email: 'david.vance@example.com',
    parent_phone: '+1 555 444 8811',
    parent_govt_id: 'DL-991823-V',
    proxy_name: 'Arthur Vance',
    proxy_phone: '+1 555 444 9900',
    proxy_relation: 'Grandfather',
    proxy_govt_id: 'ID-PASSPORT-4482',
  });

  // Emergency Lockdown State
  const [mfaCode, setMfaCode] = useState('');
  const [lockdownReason, setLockdownReason] = useState('Immediate campus perimeter lockdown authorization');

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // Extract schoolId from JWT token
      let schoolId = user?.schoolId || user?.institution_id || '';
      if (!schoolId && token) {
        try {
          const parts = token.split('.');
          if (parts.length === 3) {
            const decoded = JSON.parse(atob(parts[1]));
            schoolId = decoded.schoolId || '';
          }
        } catch (err) {
          console.error('Failed to decode token:', err);
        }
      }

      if (!schoolId) {
        console.warn('No school ID available for fetching staff data');
        setLoading(false);
        return;
      }

      const [usersRes, studentsRes, visitorsRes, auditRes] = await Promise.all([
        fetch(`http://localhost:5225/api/schools/${schoolId}/users`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch('http://localhost:5225/api/v1/users/students/list', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ ok: false })),
        fetch(`http://localhost:5225/api/schools/${schoolId}/visitors`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ ok: false })),
        fetch('http://localhost:5225/api/v1/audit', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ ok: false })),
      ]);

      if (usersRes.ok) {
        try {
          const d = await usersRes.json();
          const rawUsers = Array.isArray(d) ? d : d.users || [];
          
          // Map backend format to frontend format
          const roleMap = { 0: 'SystemAdmin', 1: 'SchoolAdmin', 2: 'Guard', 3: 'Teacher' };
          const mappedUsers = rawUsers.map((user: any) => ({
            id: user.id,
            institution_id: user.schoolId,
            role: (roleMap[user.role as keyof typeof roleMap] || 'Teacher') as any,
            sub_role: null,
            full_name: user.fullName,
            email: user.email,
            phone_number: user.phoneNumber || '',
            password_hash: user.passwordHash || '',
            govt_id_encrypted: user.phoneNumberField || '',
            profile_photo_url: '',
            mfa_enabled: user.twoFactorEnabled || false,
            mfa_method: (user.twoFactorEnabled ? 'EMAIL' : 'SMS') as any
          }));
          
          setStaffList(mappedUsers);
        } catch (err) {
          console.error('Error parsing users response:', err);
        }
      }
      if (studentsRes.ok) {
        try {
          const sd = await studentsRes.json();
          setStudentsList(sd.students || []);
        } catch (err) {
          console.error('Error parsing students:', err);
        }
      }
      if (visitorsRes.ok) {
        try {
          const vd = await visitorsRes.json();
          setVisitorsList(vd.visitors || []);
        } catch (err) {
          console.error('Error parsing visitors:', err);
        }
      }
      if (auditRes.ok) {
        try {
          const ad = await auditRes.json();
          setAuditLogs(ad.logs || []);
        } catch (err) {
          console.error('Error parsing audit logs:', err);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleEnrolStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Map form data to API contract
      const apiRequest = {
        role: staffForm.role,
        name: staffForm.full_name,
        email: staffForm.email,
        phone: staffForm.phone_number,
        twoFactorEnabled: staffForm.mfa_method === 'EMAIL' // Enable MFA if email method selected
      };

      // Extract schoolId from JWT token
      let schoolId = user?.schoolId || user?.institution_id || '';
      if (!schoolId && token) {
        try {
          const parts = token.split('.');
          if (parts.length === 3) {
            const decoded = JSON.parse(atob(parts[1]));
            schoolId = decoded.schoolId || '';
          }
        } catch (err) {
          console.error('Failed to decode token:', err);
        }
      }
      
      if (!schoolId) {
        throw new Error('School ID not found. Please login again.');
      }

      const result = await apiClient.createSchoolUser(schoolId, apiRequest as any, token);
      if (!result.ok || !result.data) {
        throw new Error(result.error || 'Failed to enrol staff');
      }

      setShowStaffModal(false);
      showToast(`Staff member '${staffForm.full_name}' enrolled successfully as ${staffForm.role}!`);
      fetchData();
      setStaffForm({
        full_name: '',
        email: '',
        phone_number: '',
        role: 'Guard',
        sub_role: '',
        employee_id: '',
        govt_id: '',
        mfa_method: 'EMAIL',
        temporary_password: 'Password123!',
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleEnrolStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/users/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          student: {
            full_name: studentForm.full_name,
            grade: studentForm.grade,
            class_room: studentForm.class_room,
            roll_number: studentForm.roll_number,
          },
          parent: {
            full_name: studentForm.parent_name,
            email: studentForm.parent_email,
            phone_number: studentForm.parent_phone,
            govt_id: studentForm.parent_govt_id,
          },
          proxies: studentForm.proxy_name
            ? [
                {
                  name: studentForm.proxy_name,
                  phone: studentForm.proxy_phone,
                  relation: studentForm.proxy_relation,
                  govt_id_encrypted: studentForm.proxy_govt_id,
                },
              ]
            : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to enrol student');

      setShowStudentModal(false);
      showToast(`Student '${studentForm.full_name}' and Guardian link enrolled successfully!`);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleTriggerLockdown = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode) {
      alert('MFA code required.');
      return;
    }

    try {
      await authorizeLockdown(mfaCode, lockdownReason);
      setShowLockdownModal(false);
      showToast('EMERGENCY LOCKDOWN AUTHORIZED AND BROADCAST.');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleResetUserPassword = async (userId: string) => {
    try {
      const res = await fetch(`/api/v1/users/${userId}/reset-password`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(data.message);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0a] text-gray-200 pb-16">
      {/* Toast Alert */}
      {actionMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-700 text-emerald-100 text-xs px-6 py-2.5 flex items-center justify-between sticky top-16 z-20 shadow-md">
          <span className="flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-300 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Control Header */}
      <div className="bg-[#0d0d0d] border-b border-gray-800 px-4 sm:px-8 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black tracking-tight text-white">Campus Administration Engine</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                {user?.role} {user?.sub_role ? `· ${user?.sub_role}` : ''}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {user?.institution_name || 'St. Jude International Academy'} · Staff KYC · Student/Guardian Access ·
              Perimeter Security
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-xl bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowLockdownModal(true)}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-600/30 transition flex items-center space-x-1.5 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Lockdown Control</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto flex space-x-2 mt-6 border-b border-gray-800 pb-0 overflow-x-auto">
          {[
            { id: 'overview', label: 'Campus Overview', icon: Building2 },
            { id: 'staff', label: `Staff KYC & Roles (${staffList.filter((s) => s.role !== 'Parent').length})`, icon: Users },
            { id: 'students', label: `Students & Guardians (${studentsList.length})`, icon: GraduationCap },
            { id: 'visitors', label: `Visitor Logs (${visitorsList.length})`, icon: UserCheck },
            { id: 'emergency', label: 'Emergency Protocols', icon: ShieldAlert },
            { id: 'audit', label: `Audit Trail (${auditLogs.length})`, icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center space-x-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#161616] text-indigo-400 border-indigo-500'
                    : 'text-gray-400 hover:text-gray-200 border-transparent hover:bg-[#161616]/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Campus Staff</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-indigo-400">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-white">
                  {staffList.filter((s) => s.role !== 'Parent').length}
                </div>
                <div className="text-[11px] text-gray-400 mt-1">Teachers, Guards, Receptionists</div>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Enrolled Students</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-blue-400">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-white">{studentsList.length}</div>
                <div className="text-[11px] text-gray-400 mt-1">Authorized for secure proxy pickup</div>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Active Visits Today</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-emerald-400">
                    <UserCheck className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-emerald-400">
                  {visitorsList.filter((v) => v.status === 'Checked-In').length}
                </div>
                <div className="text-[11px] text-gray-400 mt-1">
                  {visitorsList.filter((v) => v.status === 'At-Gate' || v.status === 'At-Reception').length} in transit queue
                </div>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Perimeter Status</span>
                  <div
                    className={`p-2 rounded-xl border ${
                      lockdown?.is_active
                        ? 'bg-red-950/80 border-red-700/80 text-red-400 animate-pulse'
                        : 'bg-[#1a1a1a] border-gray-800 text-emerald-400'
                    }`}
                  >
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                </div>
                <div
                  className={`mt-3 text-xl font-black ${
                    lockdown?.is_active ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {lockdown?.is_active ? 'LOCKDOWN ACTIVE' : 'PERIMETER SECURE'}
                </div>
                <div className="text-[11px] text-gray-400 mt-1">
                  {lockdown?.is_active ? 'Gates Locked · All Scans Blocked' : 'Gates Operational · Real-time Live'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAFF KYC & SUB-ROLES */}
        {activeTab === 'staff' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Staff Enrolment & Role Management</h3>
                <p className="text-xs text-gray-400">
                  All Government IDs encrypted at application-layer with AES-256-GCM
                </p>
              </div>
              <button
                onClick={() => setShowStaffModal(true)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold text-white flex items-center space-x-1.5 shadow cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enrol Staff Member</span>
              </button>
            </div>

            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Staff Name & Contact</th>
                    <th className="px-6 py-3.5">Role / Sub-Role</th>
                    <th className="px-6 py-3.5">Employee ID</th>
                    <th className="px-6 py-3.5">Encrypted Govt ID</th>
                    <th className="px-6 py-3.5">MFA Method</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {staffList
                    .filter((s) => s.role !== 'Parent')
                    .map((s) => (
                      <tr key={s.id} className="hover:bg-[#181818] transition">
                        <td className="px-6 py-4 flex items-center space-x-3">
                          <img
                            src={s.profile_photo_url}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover border border-gray-700"
                          />
                          <div>
                            <div className="font-bold text-white text-sm">{s.full_name}</div>
                            <div className="text-gray-400 text-[11px]">{s.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-indigo-400">{s.role}</span>
                          {s.sub_role && (
                            <span className="text-[10px] ml-1 px-1.5 py-0.5 rounded bg-[#1a1a1a] text-gray-300 border border-gray-700">
                              {s.sub_role}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-gray-300">{s.employee_id || '—'}</td>
                        <td className="px-6 py-4 font-mono text-[11px] text-gray-300">{s.govt_id_masked}</td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-0.5 rounded bg-[#1a1a1a] text-gray-300 text-[10px] font-mono border border-gray-700">
                            {s.mfa_method}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-emerald-400 font-bold text-[10px]">{s.status}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleResetUserPassword(s.id)}
                            className="px-2.5 py-1 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-lg text-[11px] transition cursor-pointer"
                          >
                            Reset Password
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* STUDENTS & PROXIES */}
        {activeTab === 'students' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Students & Authorized Pickup Proxies</h3>
                <p className="text-xs text-gray-400">
                  Cross-referenced at pickup gates before child release
                </p>
              </div>
              <button
                onClick={() => setShowStudentModal(true)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold text-white flex items-center space-x-1.5 shadow cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enrol Student & Guardians</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studentsList.map((st: any) => {
                const gradeStr = st.grade || (st.grade_class ? st.grade_class.split(' - ')[0] : 'Grade 1');
                const classStr = st.class_room || (st.grade_class && st.grade_class.includes(' - ') ? st.grade_class.split(' - ')[1] : 'Main');
                const rollStr = st.roll_number || st.student_id_number || 'N/A';
                const gradeBadge = gradeStr.replace(/Grade\s*/i, 'G');

                return (
                  <div key={st.id} className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-xl space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-gray-800">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-[#1a1a1a] border border-gray-700 flex items-center justify-center text-indigo-400 font-bold text-sm">
                          {gradeBadge}
                        </div>
                        <div>
                          <div className="font-bold text-white text-base">{st.full_name}</div>
                          <div className="text-xs text-gray-400">
                            {gradeStr} · {classStr} · Roll #{rollStr}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1a1a1a] text-gray-400 border border-gray-800">
                        {st.student_id_number || st.id}
                      </span>
                    </div>

                    {/* Guardians / Proxies Box */}
                    <div className="text-xs space-y-1.5">
                      <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                        Authorized Pickup List
                      </div>
                      {st.parents && st.parents.length > 0 ? (
                        st.parents.map((p: any, idx: number) => (
                          <div key={p.linkId || idx} className="space-y-1.5">
                            <div className="p-2.5 bg-[#161616] rounded-xl border border-gray-800 flex items-center justify-between">
                              <div>
                                <div className="font-semibold text-gray-200">{p.parentName}</div>
                                <div className="text-[11px] text-gray-400">Primary Guardian · {p.parentPhone}</div>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-medium">
                                Primary
                              </span>
                            </div>
                            {p.proxies && p.proxies.map((prx: any) => (
                              <div key={prx.id} className="p-2.5 bg-[#161616] rounded-xl border border-gray-800 flex items-center justify-between">
                                <div>
                                  <div className="font-semibold text-gray-200">{prx.name}</div>
                                  <div className="text-[11px] text-gray-400">{prx.relation} · ID: {prx.govt_id}</div>
                                </div>
                                <span className="text-[10px] px-2 py-0.5 rounded bg-[#1a1a1a] text-indigo-300 border border-gray-700 font-medium">
                                  Authorized Proxy
                                </span>
                              </div>
                            ))}
                          </div>
                        ))
                      ) : (
                        <div className="p-2.5 bg-[#161616] rounded-xl border border-gray-800 flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-gray-200">Parent / Guardian</div>
                            <div className="text-[11px] text-gray-400">Linked to school student database</div>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-medium">
                            Enrolled
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VISITORS LOG */}
        {activeTab === 'visitors' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Campus Visitor & Access Activity</h3>
            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Visitor</th>
                    <th className="px-6 py-3.5">Type & Purpose</th>
                    <th className="px-6 py-3.5">Assigned Host</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Passkey / Badge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {visitorsList.map((v) => (
                    <tr key={v.id} className="hover:bg-[#181818] transition">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white text-sm">{v.visitor_name}</div>
                        <div className="text-gray-400 text-[11px]">{v.phone_number}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-indigo-400">{v.visitor_type}</span>
                        <div className="text-gray-400 text-[11px] truncate max-w-xs">{v.purpose}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-200">{v.host_name || 'Staff Host'}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            v.status === 'Checked-In'
                              ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60'
                              : v.status === 'Checked-Out'
                              ? 'bg-[#1a1a1a] text-gray-400 border border-gray-700'
                              : 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[11px] text-gray-300">
                        {v.badge_number || v.qr_passkey}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* EMERGENCY */}
        {activeTab === 'emergency' && (
          <div className="space-y-6">
            <div className="bg-[#111111] border border-red-800/60 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-3 bg-red-950 border border-red-700 rounded-xl text-red-400">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Emergency Lockdown Protocol (MFA-Gated)</h3>
                  <p className="text-xs text-gray-400">
                    Broadcasting lockdown immediately disables all automated gate QR scans, suspends check-ins, and locks campus perimeters.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#161616] rounded-xl border border-gray-800 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Threat Reason / Directive</label>
                  <input
                    type="text"
                    value={lockdownReason}
                    onChange={(e) => setLockdownReason(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Administrator MFA Code</label>
                  <input
                    type="text"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="Enter 6-digit MFA (e.g. 123456)"
                    className="w-full max-w-xs bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-red-500"
                  />
                </div>
                <button
                  onClick={handleTriggerLockdown}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-600/30 transition flex items-center space-x-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Authorize Campus-Wide Lockdown</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* AUDIT */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Campus Security Audit Trail</h3>
            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300 font-mono">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5">Event</th>
                    <th className="px-6 py-3.5">Actor</th>
                    <th className="px-6 py-3.5">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-[11px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#181818]">
                      <td className="px-6 py-3 text-gray-400">{new Date(log.timestamp).toLocaleTimeString()}</td>
                      <td className="px-6 py-3 text-indigo-400 font-bold">{log.event_type}</td>
                      <td className="px-6 py-3 text-gray-200">
                        {log.actor_name} ({log.actor_role})
                      </td>
                      <td className="px-6 py-3 text-gray-400 truncate max-w-xs">{JSON.stringify(log.metadata)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: ENROL STAFF */}
      {showStaffModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center">
                <Users className="w-4 h-4 mr-2 text-indigo-400" />
                Staff KYC Enrolment
              </h3>
              <button onClick={() => setShowStaffModal(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleEnrolStaff} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Full Legal Name *</label>
                <input
                  type="text"
                  required
                  value={staffForm.full_name}
                  onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })}
                  placeholder="e.g. Officer Marcus Cole"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={staffForm.phone_number}
                    onChange={(e) => setStaffForm({ ...staffForm, phone_number: e.target.value })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Role *</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as any })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Teacher">Teacher</option>
                    <option value="Guard">Guard</option>
                    <option value="Receptionist">Receptionist</option>
                    <option value="SchoolAdmin">School Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Sub-Role Assignment</label>
                  <input
                    type="text"
                    value={staffForm.sub_role}
                    onChange={(e) => setStaffForm({ ...staffForm, sub_role: e.target.value })}
                    placeholder="e.g. On-duty / Gate 1"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Staff / Employee ID</label>
                  <input
                    type="text"
                    value={staffForm.employee_id}
                    onChange={(e) => setStaffForm({ ...staffForm, employee_id: e.target.value })}
                    placeholder="EMP-8821"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Government ID (AES-256)</label>
                  <input
                    type="text"
                    value={staffForm.govt_id}
                    onChange={(e) => setStaffForm({ ...staffForm, govt_id: e.target.value })}
                    placeholder="DL-NY-902188"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowStaffModal(false)}
                  className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 cursor-pointer">
                  Enrol Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ENROL STUDENT */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center">
                <GraduationCap className="w-4 h-4 mr-2 text-indigo-400" />
                Student & Pickup Proxy Registration
              </h3>
              <button onClick={() => setShowStudentModal(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleEnrolStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={studentForm.full_name}
                    onChange={(e) => setStudentForm({ ...studentForm, full_name: e.target.value })}
                    placeholder="Chloe Bennett"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Grade & Section *</label>
                  <input
                    type="text"
                    required
                    value={studentForm.grade}
                    onChange={(e) => setStudentForm({ ...studentForm, grade: e.target.value })}
                    placeholder="Grade 4"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-800">
                <span className="font-bold text-indigo-400 block mb-1">Primary Guardian</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Guardian Name"
                    value={studentForm.parent_name}
                    onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Guardian Email"
                    value={studentForm.parent_email}
                    onChange={(e) => setStudentForm({ ...studentForm, parent_email: e.target.value })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-800">
                <span className="font-bold text-indigo-400 block mb-1">Authorized Pickup Proxy (e.g. Grandfather / Driver)</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Proxy Name"
                    value={studentForm.proxy_name}
                    onChange={(e) => setStudentForm({ ...studentForm, proxy_name: e.target.value })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Relationship"
                    value={studentForm.proxy_relation}
                    onChange={(e) => setStudentForm({ ...studentForm, proxy_relation: e.target.value })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-700 text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 cursor-pointer">
                  Save Student & Proxies
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: QUICK LOCKDOWN */}
      {showLockdownModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-red-800 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <h3 className="text-sm font-bold text-red-400 flex items-center">
                <ShieldAlert className="w-4 h-4 mr-2" />
                Emergency Lockdown Authorization
              </h3>
              <button onClick={() => setShowLockdownModal(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleTriggerLockdown} className="space-y-4 text-xs">
              <p className="text-gray-400">
                Warning: Initiating a lockdown will immediately seal campus access points, alert security teams, and suspend automated scan gates.
              </p>
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Reason / Threat Code</label>
                <input
                  type="text"
                  required
                  value={lockdownReason}
                  onChange={(e) => setLockdownReason(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Administrator MFA Code</label>
                <input
                  type="text"
                  required
                  placeholder="Enter 6-digit MFA (e.g. 123456)"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowLockdownModal(false)}
                  className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-700 text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 cursor-pointer flex items-center space-x-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Authorize Lockdown</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
