import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Student, AttendanceRecord, Visitor } from '../../types';
import {
  GraduationCap,
  UserCheck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Users,
  RefreshCw,
  QrCode,
  ShieldAlert,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5225';

export const TeacherEngine: React.FC = () => {
  const { user, token } = useAuth();
  const { socket, lockdown } = useSocket();

  const [activeTab, setActiveTab] = useState<'pickup' | 'dropoff' | 'visits' | 'history'>('pickup');
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  // Pickup Form State
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [pickupPersonName, setPickupPersonName] = useState('Arthur Vance');
  const [pickupNotes, setPickupNotes] = useState('Verified photo ID at classroom door');

  // Drop-off Form State
  const [dropoffStudentId, setDropoffStudentId] = useState('');
  const [dropoffPersonName, setDropoffPersonName] = useState('David Vance');
  const [dropoffNotes, setDropoffNotes] = useState('Arrived safely at morning homeroom');

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [stRes, attRes, vRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/users/students/list`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/v1/attendance/history`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/v1/visitors`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (stRes.ok) {
        const sd = await stRes.json();
        setStudents(sd.students || []);
        if (sd.students && sd.students.length > 0 && !selectedStudentId) {
          setSelectedStudentId(sd.students[0].id);
          setDropoffStudentId(sd.students[0].id);
        }
      }
      if (attRes.ok) {
        const ad = await attRes.json();
        setAttendance(ad.records || []);
      }
      if (vRes.ok) {
        const vd = await vRes.json();
        setVisitors(vd.visitors || []);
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

  useEffect(() => {
    if (!socket) return;
    socket.on('attendance_updated', () => fetchData());
    socket.on('host_approval_requested', () => fetchData());
    return () => {
      socket.off('attendance_updated');
      socket.off('host_approval_requested');
    };
  }, [socket]);

  // Handle Pickup Verification against Authorized Proxies
  const handleVerifyPickup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/attendance/pickup-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          student_id: selectedStudentId,
          person_name: pickupPersonName,
          notes: pickupNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAlertError(data.error || 'Pickup Verification Failed: Person not authorized!');
        return;
      }

      showToast(data.message);
      fetchData();
    } catch (err: any) {
      setAlertError(err.message);
    }
  };

  // Handle Morning Drop-off
  const handleDropoff = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/attendance/drop-off`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          student_id: dropoffStudentId,
          verified_person_name: dropoffPersonName,
          notes: dropoffNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast(data.message);
      fetchData();
    } catch (err: any) {
      setAlertError(err.message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0a] text-gray-200 pb-16">
      {/* Toast Alert */}
      {actionMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-700 text-emerald-100 text-xs px-6 py-2.5 flex items-center justify-between sticky top-16 z-20 shadow-md">
          <span className="flex items-center font-medium">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400 shrink-0" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-300 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-[#0d0d0d] border-b border-gray-800 px-4 sm:px-8 py-5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black tracking-tight text-white">Classroom & Access Station</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                {user?.sub_role || 'On-duty Teacher'}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Child Pickup Security Verification · Morning Gate Drop-Off · Host Meeting Approvals
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-xl transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto flex space-x-2 mt-6 border-b border-gray-800 pb-0 overflow-x-auto">
          {[
            { id: 'pickup', label: 'Child Pickup Verification', icon: ShieldCheck },
            { id: 'dropoff', label: 'Morning Drop-Off Logger', icon: GraduationCap },
            { id: 'visits', label: `My Hosted Visits (${visitors.length})`, icon: Users },
            { id: 'history', label: `Attendance Log (${attendance.length})`, icon: Clock },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center space-x-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1a1a1a] text-indigo-400 border-indigo-500'
                    : 'text-gray-400 hover:text-gray-200 border-transparent hover:bg-[#151515]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        {/* TAB 1: PICKUP VERIFICATION (Workflow 4.5) */}
        {activeTab === 'pickup' && (
          <div className="max-w-2xl mx-auto space-y-6">
            {alertError && (
              <div className="p-4 bg-rose-950/80 border-2 border-rose-600 rounded-2xl flex items-start space-x-3 text-rose-200 text-xs shadow-xl animate-shake">
                <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-white">SECURITY ALERT: PICKUP REJECTED</div>
                  <div className="mt-1">{alertError}</div>
                </div>
              </div>
            )}

            <div className="bg-[#111111] border border-gray-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="border-b border-gray-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center">
                  <ShieldCheck className="w-5 h-5 mr-2 text-indigo-400" />
                  Child Release & Pickup Verification Station
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Cross-checks collecting person against parent & authorized proxy records in database.
                </p>
              </div>

              <form onSubmit={handleVerifyPickup} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Select Student Being Collected *</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white font-medium focus:outline-none focus:border-indigo-500"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.full_name} ({st.grade || (st.grade_class ? st.grade_class.split(' - ')[0] : 'Grade 1')} - {st.class_room || (st.grade_class && st.grade_class.includes(' - ') ? st.grade_class.split(' - ')[1] : 'Main')})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-300 mb-1">
                    Name of Person Collecting Child *
                  </label>
                  <input
                    type="text"
                    required
                    value={pickupPersonName}
                    onChange={(e) => setPickupPersonName(e.target.value)}
                    placeholder="e.g. Arthur Vance or Sarah Vance"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                  />
                  <div className="text-[11px] text-gray-500 mt-1">
                    Try entering <span className="text-emerald-400 font-semibold">"Arthur Vance"</span> (authorized
                    proxy) vs <span className="text-rose-400 font-semibold">"Unregistered Person"</span> (triggers
                    rejection).
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Teacher Verification Notes</label>
                  <input
                    type="text"
                    value={pickupNotes}
                    onChange={(e) => setPickupNotes(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <UserCheck className="w-5 h-5" />
                    <span>Verify Security Records & Release Child</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: MORNING DROP-OFF */}
        {activeTab === 'dropoff' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-[#111111] border border-gray-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="border-b border-gray-800 pb-3">
                <h3 className="text-base font-bold text-white">Morning Gate Arrival & Drop-off Logger</h3>
                <p className="text-xs text-gray-400 mt-0.5">Logs student safely received by on-duty faculty</p>
              </div>

              <form onSubmit={handleDropoff} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Student Arriving *</label>
                  <select
                    value={dropoffStudentId}
                    onChange={(e) => setDropoffStudentId(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.full_name} ({st.grade || (st.grade_class ? st.grade_class.split(' - ')[0] : 'Grade 1')})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Parent / Driver Dropping Off *</label>
                  <input
                    type="text"
                    required
                    value={dropoffPersonName}
                    onChange={(e) => setDropoffPersonName(e.target.value)}
                    placeholder="e.g. David Vance"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Notes</label>
                  <input
                    type="text"
                    value={dropoffNotes}
                    onChange={(e) => setDropoffNotes(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Log Safe Morning Drop-off</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: HOSTED VISITS */}
        {activeTab === 'visits' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Visitors Scheduled / Assigned to You</h3>
            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Visitor</th>
                    <th className="px-6 py-3.5">Purpose</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Badge / Pass</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {visitors.map((v) => (
                    <tr key={v.id} className="hover:bg-[#181818] transition">
                      <td className="px-6 py-4 font-bold text-white">{v.visitor_name}</td>
                      <td className="px-6 py-4 text-gray-300">{v.purpose}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                          {v.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[11px] text-gray-400">
                        {v.badge_number || v.qr_passkey}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: ATTENDANCE HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Classroom Attendance & Release History</h3>
            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5">Type</th>
                    <th className="px-6 py-3.5">Student</th>
                    <th className="px-6 py-3.5">Verified Person</th>
                    <th className="px-6 py-3.5">Teacher</th>
                    <th className="px-6 py-3.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {attendance.map((a) => (
                    <tr key={a.id} className="hover:bg-[#181818] transition">
                      <td className="px-6 py-4 text-gray-400">{new Date(a.timestamp).toLocaleTimeString()}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.type === 'Drop-Off'
                              ? 'bg-blue-950/80 text-blue-300 border border-blue-800'
                              : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                          }`}
                        >
                          {a.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-white">{a.student_name}</td>
                      <td className="px-6 py-4 text-gray-200">
                        {a.verified_person_name} ({a.verified_person_role})
                      </td>
                      <td className="px-6 py-4 text-gray-400">{a.handled_by_teacher_name}</td>
                      <td className="px-6 py-4 text-gray-400">{a.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
