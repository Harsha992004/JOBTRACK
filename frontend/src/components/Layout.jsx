import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Toast from './Toast';
import Spinner from './Spinner';
import { useApp } from '../context/AppContext';

function SidebarWithActive({ dark, onToggleDark }) {
  const location = useLocation();
  const navigate = useNavigate();
  const active =
    location.pathname === '/' ? 'dashboard'
    : location.pathname.startsWith('/applications') ? 'applications'
    : location.pathname === '/calendar' ? 'calendar'
    : location.pathname === '/add' || location.pathname.startsWith('/edit') ? 'add'
    : location.pathname === '/settings' ? 'settings'
    : 'dashboard';
  return <Sidebar active={active} onNavigate={(p) => navigate(p === 'dashboard' ? '/' : `/${p}`)} dark={dark} onToggleDark={onToggleDark} />;
}

function Layout() {
  const { loading, error, fetchJobs, toast, dismissToast, dark, toggleDark } = useApp();

  return (
    <div className="flex min-h-screen bg-slate-100 dark:bg-slate-900">
      <SidebarWithActive dark={dark} onToggleDark={toggleDark} />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        {loading ? (
          <Spinner label="Loading your applications..." />
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 max-w-lg">
            <h2 className="text-lg font-semibold text-red-800 dark:text-red-300">Failed to load data</h2>
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>
            <button
              onClick={fetchJobs}
              className="mt-4 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
      <Toast toast={toast} onClose={dismissToast} />
    </div>
  );
}

export default Layout;
