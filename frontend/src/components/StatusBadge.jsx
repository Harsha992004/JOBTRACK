import { STATUS_STYLES } from '../data/applications';

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset ${
        STATUS_STYLES[status] || 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 ring-slate-500/20'
      }`}
    >
      {status}
    </span>
  );
}

export default StatusBadge;
