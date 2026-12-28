import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { jobsApi } from '../api';

const AppContext = createContext(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

const getErrorMessage = (err) => {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors.join(', ');
  if (data?.message) return data.message;
  if (err.code === 'ECONNABORTED' || !err.response) return 'Cannot reach the server. Is the backend running?';
  return 'Something went wrong. Please try again.';
};

export function AppProvider({ children }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const [dark, setDark] = useState(() => localStorage.getItem('jobtrack-theme') === 'dark');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('jobtrack-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const notify = useCallback((message, type = 'success') => setToast({ message, type }), []);
  const dismissToast = useCallback(() => setToast(null), []);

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

  const bumpRefresh = () => setRefreshToken((t) => t + 1);

  const handleSubmit = async (app) => {
    try {
      if (app.id && applications.some((a) => a.id === app.id)) {
        const updated = await jobsApi.update(app);
        setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        notify('Application updated successfully.');
      } else {
        const created = await jobsApi.create(app);
        setApplications((prev) => [created, ...prev]);
        notify('Application added successfully.');
      }
      bumpRefresh();
      return true;
    } catch (err) {
      notify(getErrorMessage(err), 'error');
      return false;
    }
  };

  const handleDelete = async (id) => {
    try {
      await jobsApi.remove(id);
      setApplications((prev) => prev.filter((a) => a.id !== id));
      notify('Application deleted.');
      bumpRefresh();
      return true;
    } catch (err) {
      notify(getErrorMessage(err), 'error');
      return false;
    }
  };

  const handleUpdated = (updated) => {
    setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    bumpRefresh();
  };

  const value = {
    applications,
    loading,
    error,
    fetchJobs,
    toast,
    notify,
    dismissToast,
    dark,
    toggleDark: () => setDark((d) => !d),
    refreshToken,
    handleSubmit,
    handleDelete,
    handleUpdated,
    getErrorMessage,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
