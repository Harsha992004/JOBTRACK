import {
  LayoutDashboard,
  Briefcase,
  PlusCircle,
  Settings,
  Zap,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'My Applications', icon: Briefcase },
  { id: 'add', label: 'Add Application', icon: PlusCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function Sidebar({ active, onNavigate }) {
  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-300 flex flex-col min-h-screen">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-6 border-b border-slate-800">
        <div className="w-9 h-9 rounded-lg bg-indigo-500 flex items-center justify-center">
          <Zap className="w-5 h-5 text-white" fill="currentColor" />
        </div>
        <span className="text-xl font-bold text-white tracking-tight">JobTrack</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              active === id
                ? 'bg-indigo-500/15 text-indigo-300'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Icon className="w-4.5 h-4.5 w-5 h-5" />
            {label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-slate-800 text-xs text-slate-500">
        JobTrack v1.0
      </div>
    </aside>
  );
}

export default Sidebar;
