// Shared constants and helpers for job applications.
// Data itself comes from the backend API (see src/api.js).

export const STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

export const STATUS_STYLES = {
  Applied: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  Interview: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Selected: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Rejected: 'bg-red-50 text-red-700 ring-red-600/20',
};

export const STATUS_COLORS = {
  Applied: '#3b82f6',
  Interview: '#f59e0b',
  Selected: '#10b981',
  Rejected: '#ef4444',
};

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];

export const SOURCES = ['LinkedIn', 'Naukri', 'Referral', 'Company Website', 'Other'];

export const PRIORITIES = ['Low', 'Medium', 'High'];

// Must match backend enum in models/Job.js
export const INTERVIEW_MODES = ['Online', 'Phone', 'In-person', 'Technical', 'HR'];

export const SORT_OPTIONS = [
  { value: '-applicationDate', label: 'Newest first' },
  { value: 'applicationDate', label: 'Oldest first' },
  { value: 'companyName', label: 'Company A–Z' },
  { value: '-companyName', label: 'Company Z–A' },
  { value: 'status', label: 'Status' },
];

export const getStatusCounts = (apps) =>
  STATUSES.reduce((acc, s) => {
    acc[s] = apps.filter((a) => a.status === s).length;
    return acc;
  }, {});

const toLocalDate = (value) => {
  if (!value) return null;
  const d = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const startOfWeek = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
};

export const getMonthlyData = (apps = [], monthCount = 12) => {
  const now = new Date();
  const buckets = Array.from({ length: monthCount }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthCount - 1 - i), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      month: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      count: 0,
    };
  });
  const index = new Map(buckets.map((b, i) => [b.key, i]));

  apps.forEach((a) => {
    const d = toLocalDate(a.appliedDate);
    if (!d) return;
    const idx = index.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (idx !== undefined) buckets[idx].count += 1;
  });

  return buckets.map(({ month, count }) => ({ month, count }));
};

export const getWeeklyData = (apps = [], weekCount = 8) => {
  const currentWeekStart = startOfWeek(new Date());
  const buckets = Array.from({ length: weekCount }, (_, i) => {
    const start = new Date(currentWeekStart);
    start.setDate(currentWeekStart.getDate() - (weekCount - 1 - i) * 7);
    return {
      key: start.getTime(),
      week: start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      count: 0,
    };
  });
  const index = new Map(buckets.map((b, i) => [b.key, i]));

  apps.forEach((a) => {
    const d = toLocalDate(a.appliedDate);
    if (!d) return;
    const idx = index.get(startOfWeek(d).getTime());
    if (idx !== undefined) buckets[idx].count += 1;
  });

  return buckets.map(({ week, count }) => ({ week, count }));
};

const pct = (n, d) => (d === 0 ? 0 : Math.round((n / d) * 100));

const hasEverStatus = (app, statuses) =>
  statuses.includes(app.status) ||
  (app.statusHistory || []).some((entry) => statuses.includes(entry.status));

export const getApplicationMetrics = (apps = []) => {
  const byStatus = getStatusCounts(apps);
  const total = apps.length;
  const selected = byStatus.Selected || 0;
  const decided = selected + (byStatus.Rejected || 0);
  const reachedInterview = apps.filter((a) => hasEverStatus(a, ['Interview', 'Selected'])).length;

  return {
    total,
    byStatus,
    selected,
    decided,
    reachedInterview,
    successRate: pct(selected, total),
    interviewConversionRate: pct(reachedInterview, total),
    responseRate: pct(total - (byStatus.Applied || 0), total),
    winRate: decided === 0 ? null : pct(selected, decided),
  };
};

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
