import { useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Applications from './pages/Applications';
import AddApplication from './pages/AddApplication';
import Toast from './components/Toast';
import Spinner from './components/Spinner';
import { jobsApi } from './api';

function Settings() {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
      <p className="text-sm text-slate-500 mt-1">Preferences and account settings coming soon.</p>
      <div className="mt-6 bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
        Settings UI will be built in a later phase.
      </div>
    </div>
  );
}

const getErrorMessage = (err) => {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors.join(', ');
  if (data?.message) return data.message;
  if (err.code === 'ECONNABORTED' || !err.response) return 'Cannot reach the server. Is the backend running?';
  return 'Something went wrong. Please try again.';
};

function App() {
  const [page, setPage] = useState('dashboard');
  const [editing, setEditing] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const jobs = await jobsApi.list();
      setApplications(jobs);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSubmit = async (app) => {
    try {
      if (app.id && applications.some((a) => a.id === app.id)) {
        const updated = await jobsApi.update(app);
        setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        setToast({ type: 'success', message: 'Application updated successfully.' });
      } else {
        const created = await jobsApi.create(app);
        setApplications((prev) => [created, ...prev]);
        setToast({ type: 'success', message: 'Application added successfully.' });
      }
      setEditing(null);
      setPage('applications');
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const handleDelete = async (id) => {
    try {
      await jobsApi.remove(id);
      setApplications((prev) => prev.filter((a) => a.id !== id));
      setToast({ type: 'success', message: 'Application deleted.' });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const handleEdit = (app) => {
    setEditing(app);
    setPage('add');
  };

  const navigate = (p) => {
    setEditing(null);
    setPage(p);
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar active={page} onNavigate={navigate} />
      <main className="flex-1 p-6 lg:p-8 overflow-x-hidden">
        {loading ? (
          <Spinner label="Loading your applications..." />
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 max-w-lg">
            <h2 className="text-lg font-semibold text-red-800">Failed to load data</h2>
            <p className="text-sm text-red-600 mt-1">{error}</p>
            <button
              onClick={fetchJobs}
              className="mt-4 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {page === 'dashboard' && (
              <Dashboard applications={applications} onEdit={handleEdit} onDelete={handleDelete} />
            )}
            {page === 'applications' && (
              <Applications applications={applications} onEdit={handleEdit} onDelete={handleDelete} />
            )}
            {page === 'add' && (
              <AddApplication
                initial={editing}
                onSubmit={handleSubmit}
                onCancel={() => { setEditing(null); setPage('applications'); }}
              />
            )}
            {page === 'settings' && <Settings />}
          </>
        )}
      </main>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default App;
