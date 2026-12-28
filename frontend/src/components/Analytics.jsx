import { BadgeCheck, MessagesSquare, Percent, Building2, Share2, Flag } from 'lucide-react';
import { STATUSES, STATUS_COLORS, getApplicationMetrics } from '../data/applications';

const pct = (n, d) => (d === 0 ? 0 : Math.round((n / d) * 100));

const cardCls = 'bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm';

function RateCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <div className={`${cardCls} p-4 flex items-center gap-3`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{label}{sub ? ` · ${sub}` : ''}</p>
      </div>
    </div>
  );
}

function Funnel({ byStatus, total }) {
  // Stages use current-status counts — each application counted once (no double-counting)
  const stages = [
    { name: 'Applied', count: byStatus.Applied || 0 },
    { name: 'Interview', count: byStatus.Interview || 0 },
    { name: 'Selected', count: byStatus.Selected || 0 },
  ];
  const max = Math.max(...stages.map((s) => s.count), 1);

  return (
    <div className={`${cardCls} p-5`}>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">Application Funnel</h3>
      <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
        Current stage counts · Rejected: {byStatus.Rejected || 0} (tracked separately)
      </p>
      <div className="space-y-3">
        {stages.map((stage, i) => {
          const prev = i === 0 ? total : stages[i - 1].count;
          const conv = i === 0 ? 100 : pct(stage.count, prev);
          const width = Math.max(4, (stage.count / max) * 100);
          return (
            <div key={stage.name}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="font-medium text-slate-700 dark:text-slate-200">{stage.name}</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {stage.count}
                  {i > 0 && total > 0 && <span className="text-xs ml-1">({conv}% of prev.)</span>}
                </span>
              </div>
              <div className="h-8 rounded-lg bg-slate-100 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-lg flex items-center px-3 transition-all"
                  style={{ width: `${width}%`, backgroundColor: STATUS_COLORS[stage.name] }}
                >
                  {stage.count > 0 && <span className="text-xs font-semibold text-white">{stage.count}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BreakdownList({ title, icon: Icon, items, colorMap }) {
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <div className={`${cardCls} p-5`}>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <Icon className="w-4 h-4 text-indigo-500" /> {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500">No data yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.name}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                <span className="text-slate-500 dark:text-slate-400 text-xs ml-2 shrink-0">
                  {item.count} · {pct(item.count, items.reduce((s, i) => s + i.count, 0))}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${(item.count / max) * 100}%`, backgroundColor: colorMap?.[item.name] || '#6366f1' }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const PRIORITY_COLORS = { High: '#ef4444', Medium: '#f59e0b', Low: '#3b82f6' };

function Analytics({ stats, applications = [] }) {
  if (!stats) return null;
  const { total, byStatus } = stats;
  const metrics = getApplicationMetrics(applications);

  return (
    <div className="space-y-6">
      {/* Rate cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <RateCard
          label="Success Rate"
          value={`${metrics.successRate}%`}
          sub={`${metrics.selected} selected`}
          icon={BadgeCheck}
          accent="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
        <RateCard
          label="Interview Conversion"
          value={`${metrics.interviewConversionRate}%`}
          sub={`${metrics.reachedInterview} reached interview`}
          icon={MessagesSquare}
          accent="bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400"
        />
        <RateCard
          label="Response Rate"
          value={`${metrics.responseRate}%`}
          sub="moved past Applied"
          icon={Percent}
          accent="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        />
        <RateCard
          label="Win Rate (decided)"
          value={metrics.winRate === null ? '—' : `${metrics.winRate}%`}
          sub={metrics.decided === 0 ? 'no decisions yet' : `${metrics.selected}/${metrics.decided} decided`}
          icon={Flag}
          accent="bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Funnel + breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Funnel byStatus={byStatus} total={total} />
        <BreakdownList
          title="Top Companies"
          icon={Building2}
          items={stats.byCompany || []}
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BreakdownList title="Application Sources" icon={Share2} items={stats.bySource || []} />
        <BreakdownList title="Priority Breakdown" icon={Flag} items={stats.byPriority || []} colorMap={PRIORITY_COLORS} />
      </div>
    </div>
  );
}

export default Analytics;
