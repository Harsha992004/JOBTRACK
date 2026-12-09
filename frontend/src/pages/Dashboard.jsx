import { Briefcase, CalendarCheck, MessagesSquare, BadgeCheck, XCircle } from 'lucide-react';
import StatCard from '../components/StatCard';
import StatusPieChart from '../components/charts/StatusPieChart';
import MonthlyBarChart from '../components/charts/MonthlyBarChart';
import RecentApplications from '../components/RecentApplications';
import { getStatusCounts, getMonthlyData } from '../data/applications';

function Dashboard({ applications, onEdit, onDelete }) {
  const counts = getStatusCounts(applications);
  const monthly = getMonthlyData(applications);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome back!</h1>
        <p className="text-sm text-slate-500 mt-1">Here's an overview of your job applications.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard label="Total Applications" value={applications.length} icon={Briefcase} accent="bg-indigo-50 text-indigo-600" />
        <StatCard label="Applied" value={counts.Applied} icon={CalendarCheck} accent="bg-blue-50 text-blue-600" />
        <StatCard label="Interview" value={counts.Interview} icon={MessagesSquare} accent="bg-amber-50 text-amber-600" />
        <StatCard label="Selected" value={counts.Selected} icon={BadgeCheck} accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Rejected" value={counts.Rejected} icon={XCircle} accent="bg-red-50 text-red-600" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusPieChart data={counts} />
        <MonthlyBarChart data={monthly} />
      </div>

      {/* Recent applications */}
      <RecentApplications applications={applications} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

export default Dashboard;
