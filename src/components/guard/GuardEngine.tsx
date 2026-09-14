import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Visitor, VisitorType } from '../../types';
import { QRScannerModal } from '../common/QRScannerModal';
import {
  QrCode,
  UserPlus,
  LogOut,
  ShieldAlert,
  Car,
  PackageCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Search,
  Camera,
  Smartphone,
  ChevronRight,
  Shield,
  RefreshCw,
} from 'lucide-react';

export const GuardEngine: React.FC = () => {
  const { user, token } = useAuth();
  const { socket, lockdown, triggerLockdownRequest } = useSocket();

  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Modals & Scanners
  const [showScanner, setShowScanner] = useState(false);
  const [scannerMode, setScannerMode] = useState<'gate_entry' | 'checkout'>('gate_entry');
  const [showWalkinModal, setShowWalkinModal] = useState(false);
  const [showLockdownSwipeModal, setShowLockdownSwipeModal] = useState(false);
  const [lockdownReason, setLockdownReason] = useState('Perimeter threat observed at Main Gate');

  // Walk-in Form State
  const [walkinForm, setWalkinForm] = useState({
    visitor_name: '',
    phone_number: '',
    govt_id: '',
    visitor_type: 'Contractor' as VisitorType,
    purpose: '',
    vehicle_plate: '',
    declared_equipment: '',
  });

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/visitors', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setVisitors(data.visitors || []);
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
    socket.on('visitor_list_updated', () => fetchData());
    return () => {
      socket.off('visitor_list_updated');
    };
  }, [socket]);

  const handleScanSuccess = async (passkey: string) => {
    setShowScanner(false);
    try {
      if (scannerMode === 'gate_entry') {
        const res = await fetch('/api/v1/visitors/gate-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ qr_passkey: passkey }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        showToast(`Pass Validated! Visitor ${data.visitor.visitor_name} admitted to Reception.`);
      } else {
        // Checkout verification
        const res = await fetch('/api/v1/visitors/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            qr_passkey_or_badge: passkey,
            checkout_guard_notes: 'Inspected vehicle & tools. Checked out safely.',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        showToast(`Checkout verified for ${data.visitor.visitor_name}! Gate opened.`);
      }
      fetchData();
    } catch (err: any) {
      alert(`SCAN ERROR: ${err.message}`);
    }
  };

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/visitors/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...walkinForm,
          items_brought_in: walkinForm.declared_equipment ? [walkinForm.declared_equipment] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setShowWalkinModal(false);
      showToast(`Walk-in '${data.visitor.visitor_name}' registered and dispatched to Reception.`);
      fetchData();
      setWalkinForm({
        visitor_name: '',
        phone_number: '',
        govt_id: '',
        visitor_type: 'Contractor',
        purpose: '',
        vehicle_plate: '',
        declared_equipment: '',
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendLockdownAlert = async () => {
    try {
      await triggerLockdownRequest(lockdownReason);
      setShowLockdownSwipeModal(false);
      showToast('EMERGENCY LOCKDOWN ALERT DISPATCHED TO SCHOOL ADMINISTRATORS.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const samplePasskeys = visitors.map((v) => ({
    passkey: v.qr_passkey,
    label: `${v.visitor_name} (${v.status})`,
    type: v.visitor_type,
  }));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0a] text-gray-200 pb-20">
      {/* Toast */}
      {actionMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-700 text-emerald-100 text-xs px-4 py-2.5 flex items-center justify-between sticky top-16 z-20 shadow-md">
          <span className="flex items-center font-medium">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400 shrink-0" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-300 hover:text-white ml-2 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-[#0d0d0d] border-b border-gray-800 px-4 py-4 sm:px-6">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-[#1a1a1a] rounded-xl text-indigo-400 border border-gray-800">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">Perimeter Gate Station</h1>
              <p className="text-[11px] text-gray-400">Mobile-First Access Control · Guard Terminal</p>
            </div>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-xl transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Touch Buttons (Mobile Optimized Section 10.3) */}
      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* BIG TOUCH ACTION 1: SCAN GATE QR PASS */}
        <button
          onClick={() => {
            setScannerMode('gate_entry');
            setShowScanner(true);
          }}
          className="w-full bg-gradient-to-br from-indigo-600 to-indigo-800 hover:from-indigo-500 hover:to-indigo-700 active:scale-[0.98] transition p-5 rounded-2xl shadow-xl shadow-indigo-900/30 flex items-center justify-between text-left cursor-pointer border border-indigo-500/30"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white backdrop-blur-xs shadow-inner">
              <QrCode className="w-7 h-7" />
            </div>
            <div>
              <div className="text-base font-black text-white">Scan Visitor QR Pass</div>
              <div className="text-xs text-indigo-200 mt-0.5">Validate scheduled visitors & transit pass</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-indigo-200" />
        </button>

        {/* BIG TOUCH ACTION 2: REGISTER WALK-IN */}
        <button
          onClick={() => setShowWalkinModal(true)}
          className="w-full bg-[#111111] hover:bg-[#181818] border border-gray-800 active:scale-[0.98] transition p-5 rounded-2xl shadow-lg flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-[#1a1a1a] flex items-center justify-center text-indigo-400 border border-gray-700">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-bold text-white">Register Walk-in at Gate</div>
              <div className="text-xs text-gray-400 mt-0.5">Contractors, delivery, unscheduled visitors</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400" />
        </button>

        {/* BIG TOUCH ACTION 3: SCAN OUT / EXIT VERIFICATION */}
        <button
          onClick={() => {
            setScannerMode('checkout');
            setShowScanner(true);
          }}
          className="w-full bg-[#111111] hover:bg-[#181818] border border-gray-800 active:scale-[0.98] transition p-5 rounded-2xl shadow-lg flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-[#1a1a1a] flex items-center justify-center text-emerald-400 border border-gray-700">
              <LogOut className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-bold text-white">Scan Out / Exit Verification</div>
              <div className="text-xs text-gray-400 mt-0.5">Verify badge & cross-check declared tools</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400" />
        </button>

        {/* EMERGENCY LOCKDOWN SWIPE TRIGGER BUTTON (Workflow 4.4 Step 1) */}
        <div className="pt-2">
          <button
            onClick={() => setShowLockdownSwipeModal(true)}
            className="w-full bg-rose-950/40 hover:bg-rose-950/70 border-2 border-rose-700/80 active:scale-[0.98] transition p-4 rounded-2xl shadow-lg flex items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-rose-600 rounded-xl text-white animate-pulse">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-black text-rose-100 uppercase tracking-wide">
                  Emergency Lockdown Alert
                </div>
                <div className="text-[11px] text-rose-300">Swipe to alert School Administrators immediately</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-rose-300" />
          </button>
        </div>

        {/* RECENT GATE ACTIVITY FEED */}
        <div className="pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1 text-indigo-400" />
              Recent Gate Pass Logs
            </h3>
            <span className="text-[10px] text-gray-500">{visitors.length} total</span>
          </div>

          <div className="space-y-2">
            {visitors.slice(0, 5).map((v) => (
              <div
                key={v.id}
                className="bg-[#111111] border border-gray-800 rounded-xl p-3 flex items-center justify-between text-xs hover:border-gray-700 transition"
              >
                <div>
                  <div className="font-bold text-white">{v.visitor_name}</div>
                  <div className="text-[11px] text-gray-400">
                    {v.visitor_type} · {v.purpose}
                  </div>
                  {v.vehicle_plate && (
                    <div className="text-[10px] text-gray-500 flex items-center mt-0.5">
                      <Car className="w-3 h-3 mr-1" />
                      Plate: {v.vehicle_plate}
                    </div>
                  )}
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    v.status === 'Checked-In'
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                      : v.status === 'Checked-Out'
                      ? 'bg-[#1a1a1a] text-gray-400 border border-gray-800'
                      : 'bg-amber-950/80 text-amber-300 border border-amber-800'
                  }`}
                >
                  {v.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* QR SCANNER MODAL */}
      <QRScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScanSuccess={handleScanSuccess}
        title={scannerMode === 'gate_entry' ? 'Scan Gate Entry Pass' : 'Scan Exit Pass / Badge'}
        subtitle="Hold QR pass in front of camera or select test pass"
        samplePasskeys={samplePasskeys}
      />

      {/* MODAL: REGISTER WALK-IN AT GATE */}
      {showWalkinModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center">
                <UserPlus className="w-4 h-4 mr-2 text-indigo-400" />
                Gate Walk-in Registration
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
                  placeholder="e.g. Sam Miller (Technician)"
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
                    placeholder="+1 555 333 9911"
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
                    <option value="Contractor">Contractor</option>
                    <option value="Official">Official</option>
                    <option value="Parent">Parent</option>
                    <option value="Guest">Guest</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Purpose of Visit *</label>
                <input
                  type="text"
                  required
                  value={walkinForm.purpose}
                  onChange={(e) => setWalkinForm({ ...walkinForm, purpose: e.target.value })}
                  placeholder="e.g. HVAC system emergency repair"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Vehicle License Plate</label>
                <input
                  type="text"
                  value={walkinForm.vehicle_plate}
                  onChange={(e) => setWalkinForm({ ...walkinForm, vehicle_plate: e.target.value })}
                  placeholder="e.g. 8XYZ-102"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Declared Equipment / Tools</label>
                <input
                  type="text"
                  value={walkinForm.declared_equipment}
                  onChange={(e) => setWalkinForm({ ...walkinForm, declared_equipment: e.target.value })}
                  placeholder="e.g. 1x Toolbox, 1x Multimeter (Checked on exit)"
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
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
                  Admit to Reception
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SWIPE TO LOCKDOWN */}
      {showLockdownSwipeModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border-2 border-rose-700 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-rose-600 rounded-xl">
                <ShieldAlert className="w-6 h-6 text-white animate-bounce" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase">Trigger Lockdown Alert</h3>
                <p className="text-xs text-rose-300">Transmits urgent alert to Principal & Administrators</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Threat Reason</label>
                <input
                  type="text"
                  value={lockdownReason}
                  onChange={(e) => setLockdownReason(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLockdownSwipeModal(false)}
                  className="flex-1 py-2.5 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendLockdownAlert}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-600/40 cursor-pointer"
                >
                  Confirm Lockdown Alert
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
