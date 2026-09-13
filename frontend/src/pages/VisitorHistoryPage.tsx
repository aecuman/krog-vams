import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Visitor {
  id: string;
  schoolId: string;
  fullName: string;
  phone: string;
  vehicleLicensePlate: string;
}

interface Visit {
  id: string;
  schoolId: string;
  visitorId: string;
  visitType: string;
  purpose: string;
  hostTeacherName?: string;
  checkedInAt: string;
  checkedOutAt?: string;
  status: string;
  badgeCode: string;
}

export default function VisitorHistoryPage() {
  const { user, schoolId } = useAuth();
  const navigate = useNavigate();
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  const [visitorVisits, setVisitorVisits] = useState<Visit[]>([]);

  useEffect(() => {
    if (!user || !schoolId) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5062/api';

        const [visitorsRes, visitsRes] = await Promise.all([
          fetch(`${apiUrl}/schools/${schoolId}/visitors`),
          fetch(`${apiUrl}/schools/${schoolId}/visits`),
        ]);

        if (!visitorsRes.ok || !visitsRes.ok) {
          throw new Error('Failed to fetch data');
        }

        const visitorsData = await visitorsRes.json();
        const visitsData = await visitsRes.json();

        setVisitors(visitorsData);
        setVisits(visitsData);
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load visitor data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, schoolId, navigate]);

  const handleSelectVisitor = (visitor: Visitor) => {
    setSelectedVisitor(visitor);
    const visitorAllVisits = visits.filter(v => v.visitorId === visitor.id);
    setVisitorVisits(visitorAllVisits.sort((a, b) => 
      new Date(b.checkedInAt).getTime() - new Date(a.checkedInAt).getTime()
    ));
  };

  if (!user || !['Guard', 'SchoolAdmin'].includes(user.role)) {
    return <div className="container mx-auto p-4"><p className="text-red-500">Access Denied: Guard or School Admin only</p></div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Visitor History</h1>
        <p className="text-gray-600">View visitor records and visit history</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visitors List */}
        <div className="lg:col-span-1">
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">Visitors ({visitors.length})</h2>
            </div>
            {loading ? (
              <div className="p-6 text-center text-gray-500">Loading...</div>
            ) : visitors.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No visitors found</div>
            ) : (
              <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {visitors.map((visitor) => (
                  <button
                    key={visitor.id}
                    onClick={() => handleSelectVisitor(visitor)}
                    className={`w-full text-left px-6 py-3 hover:bg-gray-50 transition ${
                      selectedVisitor?.id === visitor.id ? 'bg-blue-50 border-l-4 border-blue-600' : ''
                    }`}
                  >
                    <p className="font-medium text-gray-900">{visitor.fullName}</p>
                    <p className="text-sm text-gray-600">{visitor.phone}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Visitor Details and Visit History */}
        <div className="lg:col-span-2">
          {selectedVisitor ? (
            <div className="space-y-6">
              {/* Visitor Info */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Visitor Information</h2>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Full Name</label>
                    <p className="text-gray-900">{selectedVisitor.fullName}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone</label>
                    <p className="text-gray-900">{selectedVisitor.phone}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Vehicle License Plate</label>
                    <p className="text-gray-900">{selectedVisitor.vehicleLicensePlate}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Total Visits</label>
                    <p className="text-gray-900">{visitorVisits.length}</p>
                  </div>
                </div>
              </div>

              {/* Visit History */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Visit History</h2>
                {visitorVisits.length === 0 ? (
                  <div className="text-center text-gray-500 py-4">No visits recorded</div>
                ) : (
                  <div className="space-y-3">
                    {visitorVisits.map((visit) => (
                      <div key={visit.id} className="border border-gray-200 rounded p-4 hover:bg-gray-50">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium text-gray-900">{visit.purpose}</p>
                            <p className="text-sm text-gray-600">
                              {visit.visitType === 'WalkIn' ? '🚶 Walk-in' : '📋 Pre-registered'}
                            </p>
                          </div>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            visit.status === 'In' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                          }`}>
                            {visit.status === 'In' ? 'Checked In' : 'Checked Out'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p>Check-in: {new Date(visit.checkedInAt).toLocaleString()}</p>
                          {visit.checkedOutAt && (
                            <p>Check-out: {new Date(visit.checkedOutAt).toLocaleString()}</p>
                          )}
                          {visit.hostTeacherName && <p>Host: {visit.hostTeacherName}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
              Select a visitor to view details and visit history
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
