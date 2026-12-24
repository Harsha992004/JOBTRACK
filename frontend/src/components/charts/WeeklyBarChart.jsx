import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

function WeeklyBarChart({ data, dark }) {
  const tickFill = dark ? '#94a3b8' : '#64748b';
  const gridStroke = dark ? '#334155' : '#e2e8f0';

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">Weekly Activity</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Applications added over the last 8 weeks</p>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickFill }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: dark ? '#334155' : '#f1f5f9' }}
            contentStyle={{
              borderRadius: '8px',
              border: `1px solid ${gridStroke}`,
              fontSize: '13px',
              backgroundColor: dark ? '#1e293b' : '#ffffff',
              color: dark ? '#e2e8f0' : '#0f172a',
            }}
            formatter={(value) => [`${value} applications`, 'Count']}
            labelFormatter={(label) => `Week of ${label}`}
          />
          <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default WeeklyBarChart;
