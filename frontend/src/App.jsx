import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import Spinner from './components/Spinner';
import { jobsApi } from './api';
import { useEffect, useRef, useState } from 'react';

// Lazy-loaded pages (code-split)
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Applications = lazy(() => import('./pages/Applications'));
const AddApplication = lazy(() => import('./pages/AddApplication'));
const ApplicationDetail = lazy(() => import('./pages/ApplicationDetail'));
const Calendar = lazy(() => import('./pages/Calendar'));

function Settings() {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Preferences and account settings coming soon.</p>
      <div className="mt-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 text-sm text-slate-500 dark:text-slate-400">
        Settings UI will be built in a later phase.
      </div>
    </div>
  );
}

// ---- Route wrappers: adapt context + router to existing page props ----

function DashboardRoute() {
  const { applications, handleDelete, handleUpdated, dark, refreshToken } = useApp();
  const navigate = useNavigate();
  return (
    <Dashboard
      applications={applications}
      dark={dark}
      refreshToken={refreshToken}
      onEdit={(app) => navigate(`/edit/${app.id}`)}
      onDelete={handleDelete}
      onView={(app) => navigate(`/applications/${app.id}`)}
    />
  );
}

function ApplicationsRoute() {
  const { handleDelete, refreshToken, notify } = useApp();
  const navigate = useNavigate();
  return (
    <Applications
      onEdit={(app) => navigate(`/edit/${app.id}`)}
      onDelete={handleDelete}
      onView={(app) => navigate(`/applications/${app.id}`)}
      refreshToken={refreshToken}
      onNotify={notify}
    />
  );
}

function AddRoute() {
  const { handleSubmit, notify } = useApp();
  const navigate = useNavigate();
  return (
    <AddApplication
      onSubmit={async (app) => {
        const ok = await handleSubmit(app);
        if (ok) navigate('/applications');
      }}
      onCancel={() => navigate('/applications')}
    />
  );
}

function EditRoute() {
  const { id } = useParams();
  const { applications, handleSubmit } = useApp();
  const navigate = useNavigate();
  const [initial, setInitial] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fromList = applications.find((a) => a.id === id);
    if (fromList) {
      setInitial(fromList);
      setLoading(false);
      return;
    }
    jobsApi.get(id)
      .then(setInitial)
      .catch(() => navigate('/applications', { replace: true }))
      .finally(() => setLoading(false));
  }, [id, applications, navigate]);

  if (loading) return <Spinner label="Loading application..." />;
  if (!initial) return null;

  return (
    <AddApplication
      initial={initial}
      onSubmit={async (app) => {
        const ok = await handleSubmit(app);
        if (ok) navigate('/applications');
      }}
      onCancel={() => navigate('/applications')}
    />
  );
}

function DetailRoute() {
  const { id } = useParams();
  const { applications, handleDelete, handleUpdated, notify } = useApp();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const fetchedRef = useRef(null);

  useEffect(() => {
    const fromList = applications.find((a) => a.id === id);
    if (fromList) {
      fetchedRef.current = id;
      setApp(fromList);
      setLoading(false);
      return;
    }
    if (fetchedRef.current === id) return;
    fetchedRef.current = id;
    jobsApi.get(id)
      .then(setApp)
      .catch(() => navigate('/applications', { replace: true }))
      .finally(() => setLoading(false));
  }, [id, applications, navigate]);

  if (loading) return <Spinner label="Loading application..." />;
  if (!app) return null;

  return (
    <ApplicationDetail
      app={app}
      onBack={() => navigate(-1)}
      onEdit={(a) => navigate(`/edit/${a.id}`)}
      onDelete={async (delId) => {
        const ok = await handleDelete(delId);
        if (ok) navigate('/applications');
        return ok;
      }}
      onUpdated={(updated) => {
        setApp(updated);
        handleUpdated(updated);
      }}
      onNotify={notify}
    />
  );
}

function CalendarRoute() {
  const { applications } = useApp();
  const navigate = useNavigate();
  return <Calendar applications={applications} onView={(app) => navigate(`/applications/${app.id}`)} />;
}

function NotFound() {
  return (
    <div className="text-center py-20">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Page not found</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">The page you're looking for doesn't exist.</p>
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<Spinner label="Loading page..." />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardRoute />} />
          <Route path="applications" element={<ApplicationsRoute />} />
          <Route path="applications/:id" element={<DetailRoute />} />
          <Route path="calendar" element={<CalendarRoute />} />
          <Route path="add" element={<AddRoute />} />
          <Route path="edit/:id" element={<EditRoute />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
