import {
  LayoutDashboard,
  Briefcase,
  CalendarDays,
  PlusCircle,
  Settings,
  Zap,
  Sun,
  Moon,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'My Applications', icon: Briefcase },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'add', label: 'Add Application', icon: PlusCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function ThemeToggle({ dark, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label="Toggle dark mode"
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

function Sidebar({ active, onNavigate, dark, onToggleDark }) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 bg-slate-900 text-slate-300 flex-col min-h-screen sticky top-0">
        <div className="flex items-center gap-2 px-6 py-6 border-b border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-indigo-500 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" fill="currentColor" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">JobTrack</span>
        </div>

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
              <Icon className="w-5 h-5" />
              {label}
            </button>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-slate-800 flex items-center justify-between">
          <span className="px-3 text-xs text-slate-500">JobTrack v2.0</span>
          <ThemeToggle dark={dark} onToggle={onToggleDark} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden sticky top-0 z-40 bg-slate-900 text-slate-300">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" fill="currentColor" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">JobTrack</span>
          </div>
          <ThemeToggle dark={dark} onToggle={onToggleDark} />
        </div>
        <nav className="flex gap-1 px-3 pb-2 overflow-x-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                active === id
                  ? 'bg-indigo-500/15 text-indigo-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}

export default Sidebar;
