import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Institution, Invoice, User, AuditLog, SubscriptionTier } from '../../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5225';
import {
  Building2,
  Receipt,
  Users,
  ShieldCheck,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  DollarSign,
  TrendingUp,
  Search,
  Filter,
  RefreshCw,
  Key,
  Ban,
  Lock,
} from 'lucide-react';

export const PlatformEngine: React.FC = () => {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'institutions' | 'invoices' | 'staff' | 'audit'>('overview');

  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Modals
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInstId, setSelectedInstId] = useState<string>('');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);

  // Onboard Form State
  const [onboardForm, setOnboardForm] = useState({
    name: '',
    registration_no: '',
    tax_id: '',
    subscription_tier: 'Enterprise' as SubscriptionTier,
    billing_contact: '',
    physical_address: '',
    official_email: '',
    official_phone: '',
    super_admin_name: '',
    super_admin_email: '',
    super_admin_phone: '',
    super_admin_govt_id: '',
  });

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [instRes, usersRes, auditRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/institutions`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/v1/users`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/v1/audit`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (instRes.ok) {
        const d = await instRes.json();
        setInstitutions(d.institutions || []);
        // Fetch invoices for each institution
        const allInvoices: Invoice[] = [];
        for (const inst of d.institutions || []) {
          const invRes = await fetch(`${API_BASE_URL}/api/v1/institutions/${inst.id}/invoices`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (invRes.ok) {
            const idata = await invRes.json();
            allInvoices.push(...(idata.invoices || []));
          }
        }
        setInvoices(allInvoices);
      }

      if (usersRes.ok) {
        const ud = await usersRes.json();
        setUsersList(ud.users || []);
      }

      if (auditRes.ok) {
        const ad = await auditRes.json();
        setAuditLogs(ad.logs || []);
      }
    } catch (err) {
      console.error('Error fetching platform data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const showNotification = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Convert snake_case to PascalCase for backend API
      const requestBody = {
        Name: onboardForm.name,
        RegistrationNo: onboardForm.registration_no,
        TaxId: onboardForm.tax_id,
        SubscriptionTier: onboardForm.subscription_tier,
        BillingContact: onboardForm.billing_contact,
        PhysicalAddress: onboardForm.physical_address,
        OfficialEmail: onboardForm.official_email,
        OfficialPhone: onboardForm.official_phone,
        SuperAdminName: onboardForm.super_admin_name,
        SuperAdminEmail: onboardForm.super_admin_email,
        SuperAdminPhone: onboardForm.super_admin_phone,
        SuperAdminGovtId: onboardForm.super_admin_govt_id,
      };

      const res = await fetch(`${API_BASE_URL}/api/v1/institutions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(requestBody),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to onboard school');

      setShowOnboardModal(false);
      setWizardStep(1);
      showNotification(`Institution '${data.institution.name}' onboarded successfully with status Pending!`);
      fetchData();
      setOnboardForm({
        name: '',
        registration_no: '',
        tax_id: '',
        subscription_tier: 'Enterprise',
        billing_contact: '',
        physical_address: '',
        official_email: '',
        official_phone: '',
        super_admin_name: '',
        super_admin_email: '',
        super_admin_phone: '',
        super_admin_govt_id: '',
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAuthorizeInvoice = async (instId: string, invoiceId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/institutions/${instId}/invoices/${invoiceId}/authorize`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showNotification('Invoice authorized by Platform Administration.');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReconcilePayment = async (instId: string, invoiceId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/institutions/${instId}/invoices/${invoiceId}/pay`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showNotification('Subscription payment reconciled and confirmed by Finance.');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleActivateInstitution = async (instId: string) => {
    try {
      const res = await fetch(`/api/v1/institutions/${instId}/activate`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showNotification('Institution activated! Super School Admin can now log in.');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleInstitutionStatus = async (instId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Active' ? 'Suspended' : 'Active';
    try {
      const res = await fetch(`/api/v1/institutions/${instId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showNotification(`Institution status changed to ${newStatus}.`);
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
      showNotification(data.message);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // KPI Calculations
  const totalRevenue = invoices.filter((i) => i.status === 'Paid').reduce((acc, i) => acc + i.amount, 0);
  const pendingInvoicesCount = invoices.filter((i) => i.status === 'Pending_Authorization').length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0a0a0a] text-gray-200 pb-16">
      {/* Top Banner Alert */}
      {actionMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-700 text-emerald-100 text-xs px-6 py-2.5 flex items-center justify-between animate-in fade-in sticky top-16 z-20 shadow-md">
          <span className="flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-300 hover:text-white cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Control Plane Nav Header */}
      <div className="bg-[#0d0d0d] border-b border-gray-800 px-4 sm:px-8 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black tracking-tight text-white">System Owner Control Plane</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a1a1a] text-indigo-400 border border-gray-800">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Multi-Tenant Cloud Control Plane · SaaS Invoicing · Institution Provisioning · Security Compliance
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-xl bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 transition cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowOnboardModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition flex items-center space-x-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Onboard New School</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto flex space-x-2 mt-6 border-b border-gray-800 pb-0 overflow-x-auto">
          {[
            { id: 'overview', label: 'Platform Overview', icon: TrendingUp },
            { id: 'institutions', label: `Institutions (${institutions.length})`, icon: Building2 },
            { id: 'invoices', label: `Billing & Invoices (${invoices.length})`, icon: Receipt },
            { id: 'staff', label: `Platform Staff (${usersList.filter((u) => !u.institution_id).length})`, icon: Users },
            { id: 'audit', label: `System Audit Logs (${auditLogs.length})`, icon: ShieldCheck },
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

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Total Institutions</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-indigo-400">
                    <Building2 className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-white">{institutions.length}</div>
                <div className="text-[11px] text-gray-400 mt-1">
                  <span className="text-emerald-400 font-semibold">
                    {institutions.filter((i) => i.status === 'Active').length} Active
                  </span>{' '}
                  · {institutions.filter((i) => i.status === 'Pending').length} Pending
                </div>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Reconciled SaaS Revenue</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-emerald-400">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-emerald-400">${totalRevenue.toLocaleString()}</div>
                <div className="text-[11px] text-gray-400 mt-1">
                  {invoices.filter((i) => i.status === 'Paid').length} paid invoices across institutions
                </div>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Pending Invoices</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-amber-400">
                    <Receipt className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-amber-400">{pendingInvoicesCount}</div>
                <div className="text-[11px] text-gray-400 mt-1">Awaiting Platform Admin authorization</div>
              </div>

              <div className="bg-[#111111] border border-gray-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-400">Enrolled Users (Global)</span>
                  <div className="p-2 bg-[#1a1a1a] border border-gray-800 rounded-xl text-blue-400">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-white">{usersList.length}</div>
                <div className="text-[11px] text-gray-400 mt-1">100% Protected with Mandatory MFA</div>
              </div>
            </div>

            {/* Workflow 4.1 Quick Guide Card */}
            <div className="bg-[#111111] border border-gray-800 rounded-2xl p-6 shadow-xl">
              <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider mb-2">
                Workflow 4.1: Institution Onboarding Sequence
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#161616] rounded-xl border border-gray-800">
                  <div className="font-bold text-white mb-1">1. Create Account</div>
                  <div className="text-gray-400 text-[11px]">
                    Platform Admin enters school KYC data → status set to <span className="text-amber-400">Pending</span>.
                  </div>
                </div>
                <div className="p-3 bg-[#161616] rounded-xl border border-gray-800">
                  <div className="font-bold text-white mb-1">2. Assign & Authorize</div>
                  <div className="text-gray-400 text-[11px]">
                    Tier assigned → Invoice auto-generated → Platform Admin clicks <span className="text-indigo-400">Authorize</span>.
                  </div>
                </div>
                <div className="p-3 bg-[#161616] rounded-xl border border-gray-800">
                  <div className="font-bold text-white mb-1">3. Reconcile Payment</div>
                  <div className="text-gray-400 text-[11px]">
                    School pays subscription → Finance officer clicks <span className="text-emerald-400">Reconcile</span>.
                  </div>
                </div>
                <div className="p-3 bg-[#161616] rounded-xl border border-gray-800">
                  <div className="font-bold text-white mb-1">4. Activate & Enrol</div>
                  <div className="text-gray-400 text-[11px]">
                    Platform Admin clicks <span className="text-emerald-400">Activate</span> → Super School Admin can log in.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INSTITUTIONS */}
        {activeTab === 'institutions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Client Institutions (Multi-Tenant Directory)</h3>
              <button
                onClick={() => setShowOnboardModal(true)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold text-white flex items-center space-x-1.5 shadow cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Onboard Institution</span>
              </button>
            </div>

            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-300">
                  <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                    <tr>
                      <th className="px-6 py-3.5">Institution Name</th>
                      <th className="px-6 py-3.5">License / Tax ID</th>
                      <th className="px-6 py-3.5">Tier</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Billing Contact</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {institutions.map((inst) => (
                      <tr key={inst.id} className="hover:bg-[#181818] transition">
                        <td className="px-6 py-4">
                          <div className="font-bold text-white text-sm">{inst.name}</div>
                          <div className="text-[11px] text-gray-400 font-mono">{inst.id}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px]">
                          <div>{inst.registration_no}</div>
                          <div className="text-gray-500">{inst.tax_id}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#1a1a1a] text-indigo-300 border border-gray-700">
                            {inst.subscription_tier}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              inst.status === 'Active'
                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60'
                                : inst.status === 'Pending'
                                ? 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
                                : 'bg-red-950/80 text-red-300 border border-red-700/60'
                            }`}
                          >
                            {inst.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-gray-200">{inst.billing_contact}</div>
                          <div className="text-gray-500 text-[11px]">{inst.official_email}</div>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {inst.status === 'Pending' && (
                            <button
                              onClick={() => handleActivateInstitution(inst.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                          <button
                            onClick={() => handleToggleInstitutionStatus(inst.id, inst.status)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                              inst.status === 'Active'
                                ? 'bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/80'
                                : 'bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700'
                            }`}
                          >
                            {inst.status === 'Active' ? 'Suspend' : 'Reactivate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INVOICES & RECONCILIATION */}
        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">SaaS Billing & Invoices</h3>
                <p className="text-xs text-gray-400">Finance module payment reconciliation & platform authorization</p>
              </div>
            </div>

            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Invoice Ref</th>
                    <th className="px-6 py-3.5">Institution</th>
                    <th className="px-6 py-3.5">Amount</th>
                    <th className="px-6 py-3.5">Plan / Period</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Workflow Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {invoices.map((inv) => {
                    const inst = institutions.find((i) => i.id === inv.institution_id);
                    return (
                      <tr key={inv.id} className="hover:bg-[#181818] transition">
                        <td className="px-6 py-4 font-mono text-[11px] font-bold text-white">{inv.id}</td>
                        <td className="px-6 py-4 font-semibold text-gray-200">{inst?.name || inv.institution_id}</td>
                        <td className="px-6 py-4 font-mono font-bold text-sm text-emerald-400">
                          ${inv.amount.toLocaleString()} {inv.currency}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-gray-300 font-medium">{inv.tier}</span>
                          <span className="text-gray-500 text-[11px] block">{inv.period}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              inv.status === 'Paid'
                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60'
                                : inv.status === 'Authorized'
                                ? 'bg-blue-950/80 text-blue-300 border border-blue-700/60'
                                : 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {inv.status === 'Pending_Authorization' && (
                            <button
                              onClick={() => handleAuthorizeInvoice(inv.institution_id, inv.id)}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-semibold shadow transition cursor-pointer"
                            >
                              Authorize
                            </button>
                          )}
                          {inv.status === 'Authorized' && (
                            <button
                              onClick={() => handleReconcilePayment(inv.institution_id, inv.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-semibold shadow transition cursor-pointer"
                            >
                              Reconcile Payment
                            </button>
                          )}
                          {inv.status === 'Paid' && (
                            <span className="text-emerald-400 text-[11px] font-medium flex items-center justify-end">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              Reconciled
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PLATFORM STAFF */}
        {activeTab === 'staff' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">System Owner Staff Directory</h3>
            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Staff Member</th>
                    <th className="px-6 py-3.5">System Role</th>
                    <th className="px-6 py-3.5">Institution</th>
                    <th className="px-6 py-3.5">Encrypted Govt ID</th>
                    <th className="px-6 py-3.5">MFA Method</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {usersList
                    .map((u) => (
                      <tr key={u.id} className="hover:bg-[#181818] transition">
                        <td className="px-6 py-4 flex items-center space-x-3">
                          <img
                            src={u.profile_photo_url}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover border border-gray-700"
                          />
                          <div>
                            <div className="font-bold text-white text-sm">{u.full_name}</div>
                            <div className="text-gray-400 text-[11px]">{u.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-indigo-400">{u.role}</span>
                          {u.sub_role && <div className="text-gray-500 text-[10px]">{u.sub_role}</div>}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-gray-300">
                            {institutions.find((inst) => inst.id === u.school_id)?.name || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-gray-300">{u.govt_id_masked}</td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-0.5 rounded bg-[#1a1a1a] text-gray-300 text-[10px] font-mono border border-gray-700">
                            {u.mfa_method}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.status === 'Active' ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleResetUserPassword(u.id)}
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

        {/* TAB 5: SYSTEM AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Immutable Platform Audit Trail</h3>
            <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#161616] text-gray-400 uppercase font-semibold text-[10px] tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5">Event Type</th>
                    <th className="px-6 py-3.5">Actor</th>
                    <th className="px-6 py-3.5">Institution</th>
                    <th className="px-6 py-3.5">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 font-mono text-[11px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#181818] transition">
                      <td className="px-6 py-3 text-gray-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-3 font-bold text-indigo-400">{log.event_type}</td>
                      <td className="px-6 py-3 text-gray-200">
                        {log.actor_name || 'System / Anonymous'}
                        {log.actor_role && <span className="text-gray-500 ml-1">({log.actor_role})</span>}
                      </td>
                      <td className="px-6 py-3 text-gray-400">{log.institution_id || 'Global'}</td>
                      <td className="px-6 py-3 text-gray-400 truncate max-w-xs">
                        {JSON.stringify(log.metadata)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: ONBOARD INSTITUTION - MULTI-STEP WIZARD */}
      {showOnboardModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-6">
              <h3 className="text-base font-bold text-white flex items-center">
                <Building2 className="w-5 h-5 mr-2 text-indigo-400" />
                School Onboarding Wizard
              </h3>
              <button
                onClick={() => {
                  setShowOnboardModal(false);
                  setWizardStep(1);
                }}
                className="text-gray-400 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Progress Indicator */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-400">Step {wizardStep} of 4</span>
                <span className="text-xs text-gray-500">
                  {wizardStep === 1
                    ? 'School Information'
                    : wizardStep === 2
                    ? 'System Admin Details'
                    : wizardStep === 3
                    ? 'Billing Contact'
                    : 'Review & Submit'}
                </span>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`flex-1 h-2 rounded-full transition ${
                      step <= wizardStep ? 'bg-indigo-500' : 'bg-[#1a1a1a]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <form onSubmit={handleOnboardSubmit} className="space-y-6 text-xs">
              {/* STEP 1: School Information */}
              {wizardStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Institution Legal Name *</label>
                    <input
                      type="text"
                      required
                      value={onboardForm.name}
                      onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })}
                      placeholder="e.g. Oakridge International College"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Government Registration / License Number *</label>
                    <input
                      type="text"
                      required
                      value={onboardForm.registration_no}
                      onChange={(e) => setOnboardForm({ ...onboardForm, registration_no: e.target.value })}
                      placeholder="e.g. EDU-REG-2026-901"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Tax ID / EIN (Optional)</label>
                    <input
                      type="text"
                      value={onboardForm.tax_id}
                      onChange={(e) => setOnboardForm({ ...onboardForm, tax_id: e.target.value })}
                      placeholder="e.g. TAX-99102-C"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Physical Campus Address *</label>
                    <input
                      type="text"
                      required
                      value={onboardForm.physical_address}
                      onChange={(e) => setOnboardForm({ ...onboardForm, physical_address: e.target.value })}
                      placeholder="Street, City, State, ZIP"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: System Admin Details */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4 mb-4">
                    <p className="text-xs text-gray-400">
                      Create the initial System Admin account for your school. This person will manage all staff and settings.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Principal / Admin Full Name *</label>
                    <input
                      type="text"
                      required
                      value={onboardForm.super_admin_name}
                      onChange={(e) => setOnboardForm({ ...onboardForm, super_admin_name: e.target.value })}
                      placeholder="Dr. Katherine Cross"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Admin Official Email Address *</label>
                    <input
                      type="email"
                      required
                      value={onboardForm.super_admin_email}
                      onChange={(e) => setOnboardForm({ ...onboardForm, super_admin_email: e.target.value })}
                      placeholder="katherine.cross@oakridge.edu"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Admin Contact Phone</label>
                    <input
                      type="text"
                      value={onboardForm.super_admin_phone}
                      onChange={(e) => setOnboardForm({ ...onboardForm, super_admin_phone: e.target.value })}
                      placeholder="+1 (555) 991-0022"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Government ID Number (Encrypted)</label>
                    <input
                      type="text"
                      value={onboardForm.super_admin_govt_id}
                      onChange={(e) => setOnboardForm({ ...onboardForm, super_admin_govt_id: e.target.value })}
                      placeholder="e.g. DL-CA-9910283"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: Billing & Subscription */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4 mb-4">
                    <p className="text-xs text-gray-400">
                      Select a subscription tier. An invoice will be generated automatically after onboarding.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Subscription Tier *</label>
                    <div className="grid grid-cols-1 gap-3">
                      {[
                        { id: 'Basic', name: 'Basic', price: '$999/year', desc: 'Single Gate Entry Point' },
                        {
                          id: 'Premium',
                          name: 'Premium',
                          price: '$1,999/year',
                          desc: 'Multi-Gate + Progressive Web App',
                        },
                        {
                          id: 'Enterprise',
                          name: 'Enterprise',
                          price: '$3,499/year',
                          desc: 'Unlimited Gates + Lockdown + API',
                        },
                      ].map((tier) => (
                        <div
                          key={tier.id}
                          onClick={() => setOnboardForm({ ...onboardForm, subscription_tier: tier.id as any })}
                          className={`p-3 border rounded-xl cursor-pointer transition ${
                            onboardForm.subscription_tier === tier.id
                              ? 'border-indigo-500 bg-indigo-950/20'
                              : 'border-gray-700 hover:border-gray-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-bold text-white text-sm">{tier.name}</div>
                              <div className="text-xs text-gray-400">{tier.desc}</div>
                            </div>
                            <div className="text-sm font-bold text-indigo-400">{tier.price}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Billing Contact Name *</label>
                    <input
                      type="text"
                      required
                      value={onboardForm.billing_contact}
                      onChange={(e) => setOnboardForm({ ...onboardForm, billing_contact: e.target.value })}
                      placeholder="Finance Manager Name"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Official School Contact Email *</label>
                    <input
                      type="email"
                      required
                      value={onboardForm.official_email}
                      onChange={(e) => setOnboardForm({ ...onboardForm, official_email: e.target.value })}
                      placeholder="billing@oakridge.edu"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-2">Official School Contact Phone</label>
                    <input
                      type="text"
                      value={onboardForm.official_phone}
                      onChange={(e) => setOnboardForm({ ...onboardForm, official_phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: Review & Submit */}
              {wizardStep === 4 && (
                <div className="space-y-4">
                  <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4 mb-4">
                    <p className="text-xs text-gray-400">Review all details before submitting. An invoice will be auto-generated.</p>
                  </div>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-gray-400 mb-1">School Name</div>
                        <div className="font-semibold text-white text-sm">{onboardForm.name}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-1">Registration No</div>
                        <div className="font-semibold text-white text-sm">{onboardForm.registration_no}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-1">Subscription Tier</div>
                        <div className="font-semibold text-indigo-400 text-sm">{onboardForm.subscription_tier}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-1">Tax ID</div>
                        <div className="font-semibold text-white text-sm">{onboardForm.tax_id || 'N/A'}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-xs text-gray-400 mb-1">Campus Address</div>
                        <div className="font-semibold text-white text-sm">{onboardForm.physical_address}</div>
                      </div>
                    </div>

                    <div className="border-t border-gray-800 pt-3 mt-3">
                      <div className="text-xs font-bold text-indigo-400 mb-2">System Admin Account</div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-400 mb-1">Full Name</div>
                          <div className="font-semibold text-white text-sm">{onboardForm.super_admin_name}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400 mb-1">Email</div>
                          <div className="font-semibold text-white text-sm text-[11px]">{onboardForm.super_admin_email}</div>
                        </div>
                        <div className="col-span-2">
                          <div className="text-xs text-gray-400 mb-1">Phone</div>
                          <div className="font-semibold text-white text-sm">{onboardForm.super_admin_phone || 'Not provided'}</div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-gray-800 pt-3 mt-3">
                      <div className="text-xs font-bold text-gray-300 mb-2">Billing Information</div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-400 mb-1">Billing Contact</div>
                          <div className="font-semibold text-white text-sm">{onboardForm.billing_contact}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400 mb-1">Contact Email</div>
                          <div className="font-semibold text-white text-sm text-[11px]">{onboardForm.official_email}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-xl p-3 mt-4">
                    <p className="text-xs text-emerald-300">
                      ✓ School will be created with <strong>Pending</strong> status
                      <br />✓ System Admin account will be ready for login
                      <br />✓ Invoice will be generated for {onboardForm.subscription_tier} tier
                    </p>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-4 border-t border-gray-800 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep > 1) {
                      setWizardStep((wizardStep - 1) as any);
                    } else {
                      setShowOnboardModal(false);
                      setWizardStep(1);
                    }
                  }}
                  className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-700 text-gray-300 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {wizardStep === 1 ? 'Cancel' : 'Back'}
                </button>

                {wizardStep < 4 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((wizardStep + 1) as any)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 cursor-pointer"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/20 cursor-pointer"
                  >
                    Complete Onboarding
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
