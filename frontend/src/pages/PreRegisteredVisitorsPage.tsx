import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface PreRegistration {
  id: string;
  schoolId: string;
  visitorId: string;
  purpose: string;
  hostTeacherName: string;
  qrToken: string;
  createdAt: string;
}

interface Visitor {
  id: string;
  fullName: string;
  phone: string;
  vehicleLicensePlate: string;
}

export default function PreRegisteredVisitorsPage() {
  const { user, schoolId } = useAuth();
  const navigate = useNavigate();
  const [preRegistrations, setPreRegistrations] = useState<PreRegistration[]>([]);
  const [visitors, setVisitors] = useState<Map<string, Visitor>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedQr, setSelectedQr] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !schoolId) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5062/api';
        
        // Fetch pre-registrations (from activity logs or similar)
        // For now, we'll show this as coming soon since we need an API endpoint
        // In a real implementation, we'd have a dedicated pre-registrations endpoint
        
        // Fetch visitors for reference
        const visitorsResponse = await fetch(`${apiUrl}/schools/${schoolId}/visitors`);
        if (visitorsResponse.ok) {
          const visitorsData = await visitorsResponse.json();
          const visitorsMap = new Map<string, Visitor>(visitorsData.map((v: Visitor) => [v.id, v]));
          setVisitors(visitorsMap);
        }

        // Mock pre-registrations for demo
        setPreRegistrations([
          {
            id: '1',
            schoolId: schoolId,
            visitorId: '1',
            purpose: 'Maintenance and Repairs',
            hostTeacherName: 'Class A Teacher',
            qrToken: 'qr-demo-001',
            createdAt: new Date().toISOString(),
          }
        ]);

        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load pre-registrations');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, schoolId, navigate]);

  const copyQrToken = (token: string) => {
    navigator.clipboard.writeText(token);
    alert('QR token copied to clipboard!');
  };

  if (!user || user.role !== 'Teacher') {
    return <div className="container mx-auto p-4"><p className="text-red-500">Access Denied: Teacher only</p></div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Pre-Registered Visitors</h1>
        <p className="text-gray-600">View QR tokens for registered visitors</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8">Loading pre-registrations...</div>
      ) : preRegistrations.length === 0 ? (
        <div className="text-center py-8 text-gray-500">No pre-registered visitors found</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {preRegistrations.map((reg) => {
            const visitor = visitors.get(reg.visitorId);
            return (
              <div key={reg.id} className="bg-white shadow rounded-lg p-4 border border-gray-200 hover:shadow-lg transition">
                <div className="mb-3">
                  <h3 className="text-lg font-semibold text-gray-800">{visitor?.fullName || 'Unknown Visitor'}</h3>
                  <p className="text-sm text-gray-600">{reg.purpose}</p>
                </div>

                <div className="space-y-2 text-sm">
                  <p><span className="font-medium text-gray-700">Phone:</span> {visitor?.phone}</p>
                  <p><span className="font-medium text-gray-700">Vehicle Plate:</span> {visitor?.vehicleLicensePlate}</p>
                  <p><span className="font-medium text-gray-700">Host Teacher:</span> {reg.hostTeacherName}</p>
                  <p><span className="font-medium text-gray-700">Registered:</span> {new Date(reg.createdAt).toLocaleString()}</p>
                </div>

                <div className="mt-4 p-3 bg-gray-50 rounded border border-gray-300">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-medium text-gray-600">QR Token</span>
                    <button
                      onClick={() => setSelectedQr(selectedQr === reg.qrToken ? null : reg.qrToken)}
                      className="text-blue-600 hover:text-blue-700 text-xs font-medium"
                    >
                      {selectedQr === reg.qrToken ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {selectedQr === reg.qrToken ? (
                    <div className="flex items-center gap-2">
                      <code className="text-xs bg-white p-2 rounded border border-gray-300 flex-1 break-all">
                        {reg.qrToken}
                      </code>
                      <button
                        onClick={() => copyQrToken(reg.qrToken)}
                        className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 transition"
                      >
                        Copy
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-600 text-center py-2">Click "Show" to display QR token</div>
                  )}
                </div>

                <button
                  onClick={() => copyQrToken(reg.qrToken)}
                  className="w-full mt-4 bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700 transition text-sm font-medium"
                >
                  Copy QR Token
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
