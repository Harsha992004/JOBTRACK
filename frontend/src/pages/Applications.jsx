import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, ExternalLink, Eye, ChevronLeft, ChevronRight, Download, FileSpreadsheet } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import ConfirmDialog from '../components/ConfirmDialog';
import { SkeletonTableRows } from '../components/Skeleton';
import { formatDate, STATUSES, SOURCES, PRIORITIES, SORT_OPTIONS } from '../data/applications';
import { jobsApi } from '../api';

const PAGE_SIZE = 10;
const selectCls =
  'px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500';

function Applications({ onEdit, onDelete, onView, refreshToken, onNotify }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('-applicationDate');
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ jobs: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [deleting, setDeleting] = useState(null); // app pending delete confirmation
  const [deleteBusy, setDeleteBusy] = useState(false);
  const debounceRef = useRef(null);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    const ok = await onDelete?.(deleting.id);
    setDeleteBusy(false);
    if (ok !== false) setDeleting(null);
  };

  const handleExport = async (format) => {
    setExporting(format);
    try {
      await jobsApi.exportFile(format);
      onNotify?.(`Exported as ${format.toUpperCase()}`, 'success');
    } catch {
      onNotify?.('Export failed. Please try again.', 'error');
    } finally {
      setExporting(null);
    }
  };

  // Debounce search input
  useEffect(() => {
    debounceRef.current = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, statusFilter, sourceFilter, priorityFilter, fromDate, toDate, sort]);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: PAGE_SIZE, sort };
      if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (sourceFilter !== 'All') params.source = sourceFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const data = await jobsApi.search(params);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedQuery, statusFilter, sourceFilter, priorityFilter, fromDate, toDate, sort]);

  useEffect(() => {
    fetchPage();
  }, [fetchPage, refreshToken]);

  const hasFilters =
    debouncedQuery || statusFilter !== 'All' || sourceFilter !== 'All' ||
    priorityFilter !== 'All' || fromDate || toDate;

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setSourceFilter('All');
    setPriorityFilter('All');
    setFromDate('');
    setToDate('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Applications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {result.total} total application{result.total === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExport('csv')}
            disabled={!!exporting || result.total === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            title="Export as CSV"
          >
            <Download className="w-4 h-4" />
            {exporting === 'csv' ? 'Exporting...' : 'CSV'}
          </button>
          <button
            onClick={() => handleExport('xlsx')}
            disabled={!!exporting || result.total === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            title="Export as Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {exporting === 'xlsx' ? 'Exporting...' : 'Excel'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, location..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectCls}>
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className={selectCls}>
            <option value="All">All Sources</option>
            {SOURCES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className={selectCls}>
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={selectCls}>
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={selectCls} title="Applied from" />
            <span className="text-slate-400 text-xs">to</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={selectCls} title="Applied to" />
          </div>
        </div>
        {hasFilters && (
          <button onClick={clearFilters} className="mt-3 text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
            Clear all filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-5">
            <table className="w-full text-sm">
              <tbody>
                <SkeletonTableRows rows={8} cols={8} />
              </tbody>
            </table>
          </div>
        ) : error ? (
          <div className="p-6 text-center">
            <p className="text-sm text-red-500">{error}</p>
            <button onClick={fetchPage} className="mt-3 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-700/50 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    <th className="px-5 py-3">Company</th>
                    <th className="px-5 py-3">Job Role</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Source</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Applied</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {result.jobs.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">{app.company}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{app.role}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{app.location}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{app.source || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{app.priority}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{formatDate(app.appliedDate)}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={app.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => onView?.(app)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors" title="View details">
                            <Eye className="w-4 h-4" />
                          </button>
                          {app.url && (
                            <a href={app.url} target="_blank" rel="noreferrer"
                              className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors" title="View posting">
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button onClick={() => onEdit?.(app)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors">
                            Edit
                          </button>
                          <button onClick={() => setDeleting(app)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {result.jobs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center">
                        <p className="text-slate-400 dark:text-slate-500">No applications match your filters.</p>
                        {hasFilters && (
                          <button onClick={clearFilters} className="mt-2 text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
                            Clear filters
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {result.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Page {result.page} of {result.totalPages} · {result.total} results
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
                    disabled={page >= result.totalPages}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        title="Delete application?"
        message={deleting ? `This will permanently delete the application for ${deleting.company} — ${deleting.role}.` : ''}
        confirmLabel="Delete"
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

export default Applications;
