import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface School {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  createdByEmail: string;
}

export default function SchoolProfilePage() {
  const { user, schoolId } = useAuth();
  const navigate = useNavigate();
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({ name: '' });

  useEffect(() => {
    if (!user || !schoolId) {
      navigate('/login');
      return;
    }

    const fetchSchool = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5062/api';
        const response = await fetch(`${apiUrl}/schools`);
        if (!response.ok) {
          throw new Error('Failed to fetch school data');
        }
        const schools = await response.json();
        const currentSchool = schools.find((s: School) => s.id === schoolId);
        if (currentSchool) {
          setSchool(currentSchool);
          setFormData({ name: currentSchool.name });
        }
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load school profile');
      } finally {
        setLoading(false);
      }
    };

    fetchSchool();
  }, [user, schoolId, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // This would be implemented when backend supports school updates
    alert('School profile updates coming soon');
    setEditMode(false);
  };

  if (!user || user.role !== 'SchoolAdmin') {
    return <div className="container mx-auto p-4"><p className="text-red-500">Access Denied: School Admin only</p></div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">School Profile</h1>
        <p className="text-gray-600">Manage your school settings</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8">Loading school profile...</div>
      ) : school ? (
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800">School Information</h2>
            {!editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
              >
                Edit Profile
              </button>
            )}
          </div>

          <div className="p-6">
            {editMode ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">School Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="flex gap-4">
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">School Name</label>
                  <p className="text-gray-900">{school.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="text-gray-900">
                    <span className={`px-2 py-1 rounded text-sm font-medium ${school.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {school.active ? 'Active' : 'Inactive'}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created At</label>
                  <p className="text-gray-900">{new Date(school.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created By</label>
                  <p className="text-gray-900">{school.createdByEmail}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">School profile not found</div>
      )}
    </div>
  );
}
