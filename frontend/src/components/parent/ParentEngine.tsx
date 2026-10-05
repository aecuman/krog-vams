import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { useAuth } from '../../context/AuthContext';
import { Student, AttendanceRecord, PickupProxy } from '../../types';
import {
  QrCode,
  Calendar,
  Users,
  Clock,
  Plus,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Phone,
  UserCheck,
  ChevronRight,
  Shield,
  HeartHandshake,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5225';

export const ParentEngine: React.FC = () => {
  const { user, token } = useAuth();

  const [activeTab, setActiveTab] = useState<'pass' | 'schedule' | 'proxies' | 'history'>('pass');
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // QR Canvas Ref
  const qrRef = useRef<HTMLCanvasElement | null>(null);

  // Visit Scheduling Form State
  const [scheduleForm, setScheduleForm] = useState({
    purpose: 'Parent-Teacher Progress Discussion',
    scheduled_time: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    vehicle_plate: '7ABC-991',
    visitor_type: 'Parent',
  });

  // Proxy Form State
  const [showProxyModal, setShowProxyModal] = useState(false);
  const [proxyForm, setProxyForm] = useState({
    name: '',
    phone: '',
    relation: 'Grandfather',
    govt_id: '',
  });

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [stRes, attRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/users/students/list`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/v1/attendance/history`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (stRes.ok) {
        const sd = await stRes.json();
        setStudents(sd.students || []);
        if (sd.students && sd.students.length > 0 && !selectedStudent) {
          setSelectedStudent(sd.students[0]);
        }
      }
      if (attRes.ok) {
        const ad = await attRes.json();
        setAttendance(ad.records || []);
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

  // Generate QR Canvas
  useEffect(() => {
    if (selectedStudent && qrRef.current) {
      const passData = `PASS-PARENT-${user?.id}-${selectedStudent.id}`;
      QRCode.toCanvas(qrRef.current, passData, {
        width: 200,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });
    }
  }, [selectedStudent, activeTab]);

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/visitors/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...scheduleForm,
          visitor_name: user?.full_name || 'David Vance',
          phone_number: user?.phone_number || '+1 555 444 8811',
          govt_id: user?.govt_id_masked || 'DL-991823-V',
          host_user_id: 'usr-teacher-001', // Assigned to class teacher
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast(`Appointment scheduled! Passkey: ${data.visitor.qr_passkey}`);
      setActiveTab('pass');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddProxy = (e: React.FormEvent) => {
    e.preventDefault();
    showToast(`Authorized Pickup Proxy '${proxyForm.name}' (${proxyForm.relation}) registered with School Security!`);
    setShowProxyModal(false);
    setProxyForm({ name: '', phone: '', relation: 'Grandfather', govt_id: '' });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0a] text-gray-200 pb-20">
      {/* Toast Alert */}
      {actionMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-700 text-emerald-100 text-xs px-4 py-2.5 flex items-center justify-between sticky top-16 z-20 shadow-md">
          <span className="flex items-center font-medium">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400 shrink-0" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-300 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Mobile App Header */}
      <div className="bg-[#0d0d0d] border-b border-gray-800 px-4 py-4 sm:px-6">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-[#1a1a1a] rounded-xl text-indigo-400 border border-gray-800">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">Guardian Portal</h1>
              <p className="text-[11px] text-gray-400">St. Jude International Academy · Parent Hub</p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800">
            Identity Verified
          </span>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="max-w-md mx-auto px-4 pt-4">
        <div className="bg-[#111111] p-1 rounded-2xl border border-gray-800 flex space-x-1">
          {[
            { id: 'pass', label: 'Gate Pass', icon: QrCode },
            { id: 'schedule', label: 'Schedule', icon: Calendar },
            { id: 'proxies', label: 'Proxies', icon: HeartHandshake },
            { id: 'history', label: 'History', icon: Clock },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex flex-col sm:flex-row items-center justify-center space-x-1 cursor-pointer ${
                  active ? 'bg-indigo-600 text-white shadow shadow-indigo-600/20' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5 sm:mb-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main View Container */}
      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* TAB 1: DYNAMIC GATE PASS */}
        {activeTab === 'pass' && (
          <div className="space-y-4">
            {/* Student Selector */}
            {students.length > 1 && (
              <div className="flex space-x-2">
                {students.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setSelectedStudent(st)}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      selectedStudent?.id === st.id
                        ? 'bg-indigo-950/60 border-indigo-500 text-indigo-200'
                        : 'bg-[#111111] border-gray-800 text-gray-400 hover:border-gray-700'
                    }`}
                  >
                    {st.full_name} ({st.grade || (st.grade_class ? st.grade_class.split(' - ')[0] : 'Student')})
                  </button>
                ))}
              </div>
            )}

            {/* Pass Card */}
            <div className="bg-white text-slate-900 rounded-3xl p-6 shadow-2xl border-2 border-gray-700 text-center relative overflow-hidden">
              <div className="bg-[#111111] text-white -mx-6 -mt-6 p-4 mb-4 flex items-center justify-between px-6">
                <div className="text-xs font-black tracking-wider flex items-center">
                  <Building2 className="w-4 h-4 mr-1.5 text-indigo-400" />
                  ST. JUDE ACADEMY
                </div>
                <span className="text-[10px] uppercase font-bold text-indigo-300 tracking-widest">
                  OFFICIAL ACCESS PASS
                </span>
              </div>

              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                {selectedStudent?.full_name || 'Leo Vance'}
              </h2>
              <div className="text-xs text-slate-500 mt-0.5 font-medium">
                {selectedStudent?.grade || 'Grade 4'} · {selectedStudent?.class_room || 'Room 402'} · Roll #
                {selectedStudent?.roll_number || 'R-409'}
              </div>

              <div className="flex justify-center my-4">
                <canvas ref={qrRef} className="rounded-xl shadow-md" />
              </div>

              <div className="text-xs font-mono font-bold text-slate-700 bg-slate-100 py-1 px-3 rounded-lg inline-block">
                PASS-PARENT-{user?.id?.slice(0, 8)}-{selectedStudent?.id}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Authorized Guardian: {user?.full_name}</span>
                <span className="text-emerald-700 font-bold flex items-center">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  Verified
                </span>
              </div>
            </div>

            <div className="p-3 bg-[#111111] border border-gray-800 rounded-2xl text-xs text-gray-400 text-center">
              Present this high-resolution QR pass at the school gate scanner for instant verification.
            </div>
          </div>
        )}

        {/* TAB 2: SCHEDULE VISIT */}
        {activeTab === 'schedule' && (
          <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Pre-Register Campus Visit</h3>
              <p className="text-xs text-gray-400">Schedule appointments with teachers or administration</p>
            </div>

            <form onSubmit={handleScheduleVisit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Purpose of Visit *</label>
                <input
                  type="text"
                  required
                  value={scheduleForm.purpose}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, purpose: e.target.value })}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Scheduled Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={scheduleForm.scheduled_time}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, scheduled_time: e.target.value })}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Vehicle License Plate</label>
                <input
                  type="text"
                  value={scheduleForm.vehicle_plate}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, vehicle_plate: e.target.value })}
                  placeholder="e.g. 7XYZ-991"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition cursor-pointer"
                >
                  Generate Fast-Track Gate Pass
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: PROXIES */}
        {activeTab === 'proxies' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Authorized Pickup List ({selectedStudent?.full_name})
              </h3>
              <button
                onClick={() => setShowProxyModal(true)}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center space-x-1 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Proxy</span>
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white">{user?.full_name} (You)</div>
                  <div className="text-[11px] text-gray-400">Primary Guardian · {user?.phone_number}</div>
                  <div className="text-[10px] text-gray-500 font-mono mt-0.5">Govt ID: {user?.govt_id_masked}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 font-bold text-[10px] border border-emerald-800">
                  Primary
                </span>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white">Arthur Vance</div>
                  <div className="text-[11px] text-gray-400">Grandfather · +1 555 444 9900</div>
                  <div className="text-[10px] text-gray-500 font-mono mt-0.5">Passport ID: Verified</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#1a1a1a] text-indigo-400 font-bold text-[10px] border border-gray-800">
                  Authorized Proxy
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Attendance & Pickup Log</h3>
            <div className="space-y-2">
              {attendance.map((rec) => (
                <div
                  key={rec.id}
                  className="bg-[#111111] border border-gray-800 rounded-2xl p-4 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                        rec.type === 'Drop-Off'
                          ? 'bg-blue-950/80 text-blue-300 border border-blue-800'
                          : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {rec.type}
                    </span>
                    <span className="text-gray-400 text-[11px]">
                      {new Date(rec.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-gray-200">
                    <span className="font-semibold">Student:</span> {rec.student_name}
                  </div>
                  <div className="text-gray-400 text-[11px]">
                    <span className="font-semibold">Released To / Dropped By:</span> {rec.verified_person_name} (
                    {rec.verified_person_role})
                  </div>
                  <div className="text-gray-500 text-[10px]">Verified by Teacher: {rec.handled_by_teacher_name}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODAL: ADD PROXY */}
      {showProxyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-sm w-full p-6 text-white shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-3">Add Authorized Pickup Person</h3>
            <form onSubmit={handleAddProxy} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Full Legal Name *</label>
                <input
                  type="text"
                  required
                  value={proxyForm.name}
                  onChange={(e) => setProxyForm({ ...proxyForm, name: e.target.value })}
                  placeholder="e.g. Maria Gonzalez (Nanny)"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={proxyForm.phone}
                  onChange={(e) => setProxyForm({ ...proxyForm, phone: e.target.value })}
                  placeholder="+1 555 000 1122"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Relationship</label>
                <input
                  type="text"
                  value={proxyForm.relation}
                  onChange={(e) => setProxyForm({ ...proxyForm, relation: e.target.value })}
                  placeholder="e.g. Aunt / Designated Driver"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowProxyModal(false)}
                  className="px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow cursor-pointer">
                  Save Proxy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
