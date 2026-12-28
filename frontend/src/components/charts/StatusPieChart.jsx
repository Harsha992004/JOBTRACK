import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { STATUSES, STATUS_COLORS } from '../../data/applications';

function StatusPieChart({ data, dark }) {
  const chartData = STATUSES.map((s) => ({
    name: s,
    value: data[s] || 0,
  }));

  const tooltipStyle = {
    borderRadius: '8px',
    border: `1px solid ${dark ? '#334155' : '#e2e8f0'}`,
    fontSize: '13px',
    backgroundColor: dark ? '#1e293b' : '#ffffff',
    color: dark ? '#e2e8f0' : '#0f172a',
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
      <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">Application Status</h3>
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={3}
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${value} applications`, name]}
            contentStyle={tooltipStyle}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '13px', color: dark ? '#cbd5e1' : '#475569' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default StatusPieChart;
