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

export const getStatusCounts = (apps) =>
  STATUSES.reduce((acc, s) => {
    acc[s] = apps.filter((a) => a.status === s).length;
    return acc;
  }, {});

export const getMonthlyData = (apps) => {
  const months = {};
  apps.forEach((a) => {
    const d = new Date(a.appliedDate);
    const key = d.toLocaleString('en-US', { month: 'short' });
    months[key] = (months[key] || 0) + 1;
  });
  const order = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return order.filter((m) => months[m]).map((m) => ({ month: m, count: months[m] }));
};

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
