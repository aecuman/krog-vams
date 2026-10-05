import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Visitor, User, VisitorType } from '../../types';
import { BadgePrinterModal } from '../common/BadgePrinterModal';
import {
  Bell,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  UserCheck,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  Building2,
  RefreshCw,
  Tag,
  Users,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5225';

export const ReceptionistEngine: React.FC = () => {
  const { user, token } = useAuth();
  const { socket } = useSocket();

  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const [showWalkinModal, setShowWalkinModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Form State for Reception Walk-in
  const [walkinForm, setWalkinForm] = useState({
    visitor_name: '',
    phone_number: '',
    govt_id: '',
    visitor_type: 'Official' as VisitorType,
    purpose: '',
    host_user_id: '',
    vehicle_plate: '',
  });

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [vRes, sRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/visitors`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/v1/users`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (vRes.ok) {
        const vd = await vRes.json();
        setVisitors(vd.visitors || []);
      }
      if (sRes.ok) {
        const sd = await sRes.json();
        setStaffList((sd.users || []).filter((u: User) => u.role !== 'Parent'));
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

  // Real-time updates
  useEffect(() => {
    if (!socket) return;

    socket.on('visitor_arrived_at_gate', () => {
      fetchData();
      showToast('New visitor arrived at gate and is in transit to reception!');
    });

    socket.on('visitor_list_updated', () => {
      fetchData();
    });

    return () => {
      socket.off('visitor_arrived_at_gate');
      socket.off('visitor_list_updated');
    };
  }, [socket]);

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/visitors/walk-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(walkinForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setShowWalkinModal(false);
      showToast(`Walk-in visitor '${data.visitor.visitor_name}' registered at reception!`);
      fetchData();
      setWalkinForm({
        visitor_name: '',
        phone_number: '',
        govt_id: '',
        visitor_type: 'Official',
        purpose: '',
        host_user_id: '',
        vehicle_plate: '',
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReceptionCheckin = async (visitor: Visitor) => {
    try {
      const res = await fetch(`/api/v1/visitors/${visitor.id}/reception-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          badge_number: `BADGE-#0${Math.floor(10 + Math.random() * 90)}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSelectedVisitor(data.visitor);
      setShowPrinterModal(true);
      showToast(`Pass issued for ${data.visitor.visitor_name}! Host notified.`);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const incomingFromGate = visitors.filter((v) => v.status === 'At-Gate' || v.status === 'Pre-registered');
  const atReception = visitors.filter((v) => v.status === 'At-Reception');
  const checkedInVisitors = visitors.filter((v) => v.status === 'Checked-In');

  const filteredVisitors = visitors.filter(
    (v) =>
      (v.visitor_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.purpose || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.badge_number && v.badge_number.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0a] text-gray-200 pb-16">
      {/* Action Toast */}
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

      {/* Header Bar */}
      <div className="bg-[#0d0d0d] border-b border-gray-800 px-4 sm:px-8 py-5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black tracking-tight text-white">Reception Access & Badge Station</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                Front Desk SaaS Engine
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Live Transit Feed · Identity Verification · Thermal Badge Printing · Real-time Host Notifications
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
            <button
              onClick={() => setShowWalkinModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/30 transition flex items-center space-x-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Walk-in</span>
            </button>
          </div>
        </div>
      </div>

      {/* SPLIT-SCREEN SAAS LAYOUT (Section 4.3 & 10.3) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: INCOMING FROM GATE (5 COLS) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center">
                <Clock className="w-4 h-4 mr-1.5 text-indigo-400" />
                Incoming from Gate ({incomingFromGate.length})
              </h2>
              <span className="text-[10px] font-medium text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-700/40">
                WebSocket Live
              </span>
            </div>

            <div className="space-y-3">
              {incomingFromGate.length === 0 ? (
                <div className="bg-[#111111] border border-gray-800 rounded-2xl p-6 text-center text-xs text-gray-400">
                  No visitors currently in gate transit.
                </div>
              ) : (
                incomingFromGate.map((v) => (
                  <div
                    key={v.id}
                    className="bg-[#111111] border border-gray-800 hover:border-gray-700 rounded-2xl p-4 transition shadow-lg space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-white text-sm">{v.visitor_name}</div>
                        <div className="text-xs text-gray-400">{v.phone_number}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800/80">
                        {v.status}
                      </span>
                    </div>

                    <div className="text-xs text-gray-300">
                      <span className="font-semibold text-gray-400">Host:</span> {v.host_name || 'Staff Host'} ·{' '}
                      <span className="italic text-gray-400">"{v.purpose}"</span>
                    </div>

                    <div className="pt-2 flex justify-between items-center border-t border-gray-800">
                      <span className="text-[10px] text-gray-500 font-mono">Pass: {v.qr_passkey}</span>
                      <button
                        onClick={() => handleReceptionCheckin(v)}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow transition flex items-center space-x-1 cursor-pointer"
                      >
                        <span>Verify & Pass</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: AT RECEPTION & ACTIVE BADGES (7 COLS) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center">
                <UserCheck className="w-4 h-4 mr-1.5 text-emerald-400" />
                Active Campus Visitors ({checkedInVisitors.length})
              </h2>

              {/* Quick Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search badge / visitor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-[#111111] border border-gray-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-300">
                  <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                    <tr>
                      <th className="px-5 py-3">Badge Ref</th>
                      <th className="px-5 py-3">Visitor Name</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Host Assigned</th>
                      <th className="px-5 py-3">Check-in Time</th>
                      <th className="px-5 py-3 text-right">Reprint</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {checkedInVisitors.map((v) => (
                      <tr key={v.id} className="hover:bg-[#181818] transition">
                        <td className="px-5 py-3.5 font-mono font-bold text-emerald-400">
                          {v.badge_number || 'BADGE-#042'}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-white">{v.visitor_name}</div>
                          <div className="text-[11px] text-gray-400">{v.phone_number}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                            {v.visitor_type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-gray-200">{v.host_name}</td>
                        <td className="px-5 py-3.5 text-gray-400">
                          {v.reception_checkin_time
                            ? new Date(v.reception_checkin_time).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Active'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => {
                              setSelectedVisitor(v);
                              setShowPrinterModal(true);
                            }}
                            className="p-1.5 bg-[#1a1a1a] hover:bg-[#222222] text-indigo-400 border border-gray-800 rounded-lg transition cursor-pointer"
                            title="Print Badge"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: REGISTER WALK-IN */}
      {showWalkinModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center">
                <UserPlus className="w-4 h-4 mr-2 text-indigo-400" />
                Register Walk-in Visitor
              </h3>
              <button onClick={() => setShowWalkinModal(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleWalkinSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Visitor Full Name *</label>
                <input
                  type="text"
                  required
                  value={walkinForm.visitor_name}
                  onChange={(e) => setWalkinForm({ ...walkinForm, visitor_name: e.target.value })}
                  placeholder="e.g. Dr. Emily Thorne"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={walkinForm.phone_number}
                    onChange={(e) => setWalkinForm({ ...walkinForm, phone_number: e.target.value })}
                    placeholder="+1 555 000 0000"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Visitor Type *</label>
                  <select
                    value={walkinForm.visitor_type}
                    onChange={(e) => setWalkinForm({ ...walkinForm, visitor_type: e.target.value as any })}
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Official">Official / Inspector</option>
                    <option value="Contractor">Contractor / Maintenance</option>
                    <option value="Parent">Parent / Guardian</option>
                    <option value="Guest">Guest</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Assign Host Staff Member *</label>
                <select
                  required
                  value={walkinForm.host_user_id}
                  onChange={(e) => setWalkinForm({ ...walkinForm, host_user_id: e.target.value })}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Select Host Staff...</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.role} - {s.sub_role || 'Staff'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Purpose of Visit *</label>
                <input
                  type="text"
                  required
                  value={walkinForm.purpose}
                  onChange={(e) => setWalkinForm({ ...walkinForm, purpose: e.target.value })}
                  placeholder="e.g. Science lab equipment inspection"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Govt ID (Encrypted)</label>
                  <input
                    type="text"
                    value={walkinForm.govt_id}
                    onChange={(e) => setWalkinForm({ ...walkinForm, govt_id: e.target.value })}
                    placeholder="DL-NY-88219"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Vehicle License Plate</label>
                  <input
                    type="text"
                    value={walkinForm.vehicle_plate}
                    onChange={(e) => setWalkinForm({ ...walkinForm, vehicle_plate: e.target.value })}
                    placeholder="e.g. 7XYZ991"
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowWalkinModal(false)}
                  className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 cursor-pointer">
                  Issue Transit Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BADGE PRINTER MODAL */}
      <BadgePrinterModal
        visitor={selectedVisitor}
        isOpen={showPrinterModal}
        onClose={() => setShowPrinterModal(false)}
      />
    </div>
  );
};
