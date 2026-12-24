import { useEffect, useState } from 'react';
import { Briefcase, CalendarCheck, MessagesSquare, BadgeCheck, XCircle, Bell, CalendarClock } from 'lucide-react';
import StatCard from '../components/StatCard';
import StatusPieChart from '../components/charts/StatusPieChart';
import MonthlyBarChart from '../components/charts/MonthlyBarChart';
import WeeklyBarChart from '../components/charts/WeeklyBarChart';
import RecentApplications from '../components/RecentApplications';
import Analytics from '../components/Analytics';
import { getStatusCounts, getMonthlyData, getWeeklyData, formatDate, formatDateTime } from '../data/applications';
import { jobsApi } from '../api';

const REMINDER_WINDOW_DAYS = 7;

function Dashboard({ applications, onEdit, onDelete, onView, dark, refreshToken }) {
  const counts = getStatusCounts(applications);
  const monthly = getMonthlyData(applications);
  const weekly = getWeeklyData(applications);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    jobsApi.stats().then(setStats).catch(() => setStats(null));
  }, [applications.length, refreshToken]);

  const now = new Date();
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const windowEnd = new Date(today); windowEnd.setDate(windowEnd.getDate() + REMINDER_WINDOW_DAYS);

  const followUps = applications
    .filter((a) => a.followUpDate)
    .map((a) => ({ app: a, date: new Date(a.followUpDate) }))
    .filter(({ date }) => date <= windowEnd)
    .sort((a, b) => a.date - b.date);

  const interviews = applications
    .filter((a) => a.interview?.date)
    .map((a) => ({ app: a, date: new Date(a.interview.date) }))
    .filter(({ date }) => date >= now)
    .sort((a, b) => a.date - b.date)
    .slice(0, 5);

  const overdueCount = followUps.filter(({ date }) => date < today).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back!</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Here's an overview of your job applications.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard label="Total Applications" value={applications.length} icon={Briefcase} accent="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" />
        <StatCard label="Applied" value={counts.Applied} icon={CalendarCheck} accent="bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400" />
        <StatCard label="Interview" value={counts.Interview} icon={MessagesSquare} accent="bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400" />
        <StatCard label="Selected" value={counts.Selected} icon={BadgeCheck} accent="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" />
        <StatCard label="Rejected" value={counts.Rejected} icon={XCircle} accent="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400" />
      </div>

      {/* Reminders */}
      {(followUps.length > 0 || interviews.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" /> Follow-up Reminders
              </h3>
              {overdueCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-400 text-xs font-semibold">
                  {overdueCount} overdue
                </span>
              )}
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {followUps.slice(0, 5).map(({ app, date }) => {
                const overdue = date < today;
                const isToday = date.getTime() === today.getTime();
                return (
                  <li key={app.id}>
                    <button
                      onClick={() => onView?.(app)}
                      className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors text-left"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{app.company}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{app.role}</p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-1 rounded ${
                        overdue
                          ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400'
                          : isToday
                            ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}>
                        {overdue ? 'Overdue · ' : isToday ? 'Today · ' : ''}{formatDate(app.followUpDate)}
                      </span>
                    </button>
                  </li>
                );
              })}
              {followUps.length === 0 && (
                <li className="px-5 py-6 text-sm text-slate-400 dark:text-slate-500 text-center">No follow-ups due in the next {REMINDER_WINDOW_DAYS} days.</li>
              )}
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-indigo-500" /> Upcoming Interviews
              </h3>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {interviews.map(({ app, date }) => (
                <li key={app.id}>
                  <button
                    onClick={() => onView?.(app)}
                    className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors text-left"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{app.company}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {app.interview.mode && `${app.interview.mode} · `}{formatDateTime(app.interview.date)}
                      </p>
                    </div>
                    <span className="text-xs font-medium px-2 py-1 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      {app.status}
                    </span>
                  </button>
                </li>
              ))}
              {interviews.length === 0 && (
                <li className="px-5 py-6 text-sm text-slate-400 dark:text-slate-500 text-center">No upcoming interviews scheduled.</li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <StatusPieChart data={counts} dark={dark} />
        <MonthlyBarChart data={monthly} dark={dark} />
        <WeeklyBarChart data={weekly} dark={dark} />
      </div>

      {/* Advanced analytics */}
      <Analytics stats={stats} applications={applications} />

      {/* Recent applications */}
      <RecentApplications applications={applications} onEdit={onEdit} onDelete={onDelete} onView={onView} />
    </div>
  );
}

export default Dashboard;
