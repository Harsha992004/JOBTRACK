import { useState } from 'react';
import {
  ArrowLeft, Pencil, Trash2, ExternalLink, CalendarClock, PhoneCall,
  Video, MapPin, Building2, Banknote, Clock, Flag, Tag, FileText, Bell,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, formatDateTime, STATUSES, INTERVIEW_MODES } from '../data/applications';
import { jobsApi } from '../api';

const PRIORITY_STYLES = {
  High: 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 ring-red-600/20',
  Medium: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-600/20',
  Low: 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 ring-slate-500/20',
};

const MODE_ICONS = { Online: Video, Phone: PhoneCall, 'In-person': MapPin, Technical: Clock, HR: PhoneCall };

const cardCls = 'bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm';
const inputCls =
  'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition';
const labelCls = 'block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1';

function DetailRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-slate-400 dark:text-slate-500">{label}</p>
        <p className="text-sm text-slate-700 dark:text-slate-200">{value}</p>
      </div>
    </div>
  );
}

function ApplicationDetail({ app, onBack, onEdit, onDelete, onUpdated, onNotify }) {
  const [statusTo, setStatusTo] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Interview form state
  const [iv, setIv] = useState({
    date: app.interview?.date || '',
    mode: app.interview?.mode || '',
    interviewer: app.interview?.interviewer || '',
    notes: app.interview?.notes || '',
  });
  const [ivEditing, setIvEditing] = useState(false);

  // Follow-up state
  const [followUp, setFollowUp] = useState(app.followUpDate || '');

  const patch = async (partial, successMsg) => {
    setBusy(true);
    try {
      const updated = await jobsApi.patch(app.id, partial);
      onUpdated?.(updated);
      if (successMsg) onNotify?.(successMsg, 'success');
      return updated;
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Update failed', 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteBusy(true);
    const ok = await onDelete?.(app.id);
    setDeleteBusy(false);
    if (ok !== false) setConfirmDelete(false);
  };

  const changeStatus = async () => {
    if (!statusTo || statusTo === app.status) return;
    const updated = await patch({ status: statusTo, statusNote }, `Status updated to ${statusTo}`);
    if (updated) {
      setStatusTo('');
      setStatusNote('');
    }
  };

  const saveInterview = async () => {
    const updated = await patch({ interview: iv }, 'Interview details saved');
    if (updated) setIvEditing(false);
  };

  const clearInterview = async () => {
    const updated = await patch(
      { interview: { date: '', mode: '', interviewer: '', notes: '' } },
      'Interview details cleared'
    );
    if (updated) {
      setIv({ date: '', mode: '', interviewer: '', notes: '' });
      setIvEditing(false);
    }
  };

  const saveFollowUp = async () => {
    await patch({ followUpDate: followUp || '' }, followUp ? 'Follow-up date updated' : 'Follow-up cleared');
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const followUpDate = app.followUpDate ? new Date(app.followUpDate) : null;
  const followUpOverdue = followUpDate && followUpDate < today;
  const followUpToday = followUpDate && followUpDate.getTime() === today.getTime();

  const interviewDate = app.interview?.date ? new Date(app.interview.date) : null;
  const interviewUpcoming = interviewDate && interviewDate >= new Date();
  const ModeIcon = app.interview?.mode ? MODE_ICONS[app.interview.mode] || CalendarClock : CalendarClock;

  const history = [...(app.statusHistory || [])].sort(
    (a, b) => new Date(b.changedAt) - new Date(a.changedAt)
  );

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            onClick={onBack}
            className="mt-1 p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{app.company}</h1>
              <StatusBadge status={app.status} />
              {app.priority && (
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset ${PRIORITY_STYLES[app.priority]}`}>
                  <Flag className="w-3 h-3" /> {app.priority}
                </span>
              )}
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{app.role} · {app.location}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {app.source && (
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-xs text-slate-600 dark:text-slate-300">{app.source}</span>
              )}
              {app.tags?.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                  <Tag className="w-3 h-3" />{t}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {app.url && (
            <a href={app.url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              <ExternalLink className="w-4 h-4" /> Job Posting
            </a>
          )}
          <button onClick={() => onEdit?.(app)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors">
            <Pencil className="w-4 h-4" /> Edit
          </button>
          <button onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-500/30 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column — details */}
        <div className="lg:col-span-2 space-y-6">
          <div className={`${cardCls} p-5`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-500" /> Application Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-700">
              <DetailRow icon={Banknote} label="Salary" value={app.salary} />
              <DetailRow icon={Clock} label="Job Type" value={app.jobType} />
              <DetailRow icon={CalendarClock} label="Applied On" value={formatDate(app.appliedDate)} />
              <DetailRow icon={Flag} label="Priority" value={app.priority} />
            </div>
            {app.description && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                <p className="text-xs text-slate-400 dark:text-slate-500 mb-1 flex items-center gap-1"><FileText className="w-3 h-3" /> Description</p>
                <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{app.description}</p>
              </div>
            )}
            {app.notes && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Personal Notes</p>
                <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{app.notes}</p>
              </div>
            )}
          </div>

          {/* Status timeline */}
          <div className={`${cardCls} p-5`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">Status Timeline</h3>
            {history.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500">No status history recorded yet.</p>
            ) : (
              <ol className="relative border-l-2 border-slate-200 dark:border-slate-700 ml-2 space-y-5">
                {history.map((h, i) => (
                  <li key={i} className="ml-4">
                    <span className="absolute -left-[9px] mt-1 w-4 h-4 rounded-full bg-indigo-500 border-2 border-white dark:border-slate-800" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={h.status} />
                      <span className="text-xs text-slate-400 dark:text-slate-500">{formatDateTime(h.changedAt)}</span>
                    </div>
                    {h.note && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{h.note}</p>}
                  </li>
                ))}
              </ol>
            )}

            {/* Change status */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Update Status</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <select className={inputCls} value={statusTo} onChange={(e) => setStatusTo(e.target.value)}>
                  <option value="">Select new status...</option>
                  {STATUSES.filter((s) => s !== app.status).map((s) => <option key={s}>{s}</option>)}
                </select>
                <input
                  className={inputCls}
                  placeholder="Note (optional)"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                <button
                  onClick={changeStatus}
                  disabled={!statusTo || busy}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right column — interview & follow-up */}
        <div className="space-y-6">
          {/* Interview */}
          <div className={`${cardCls} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ModeIcon className="w-4 h-4 text-indigo-500" /> Interview
              </h3>
              {app.interview?.date && !ivEditing && (
                <button onClick={() => setIvEditing(true)} className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
                  Edit
                </button>
              )}
            </div>

            {app.interview?.date && !ivEditing ? (
              <div className="space-y-2 text-sm">
                <p className="text-slate-700 dark:text-slate-200 font-medium">
                  {interviewUpcoming ? 'Upcoming' : 'Past'} · {formatDateTime(app.interview.date)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {app.interview.mode && (
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-xs text-slate-600 dark:text-slate-300">{app.interview.mode}</span>
                  )}
                  {app.interview.interviewer && (
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-xs text-slate-600 dark:text-slate-300">{app.interview.interviewer}</span>
                  )}
                </div>
                {app.interview.notes && <p className="text-xs text-slate-500 dark:text-slate-400">{app.interview.notes}</p>}
                <button onClick={clearInterview} disabled={busy} className="text-xs text-red-500 hover:text-red-600 font-medium">
                  Remove interview
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>Date & Time</label>
                  <input type="datetime-local" className={inputCls} value={iv.date} onChange={(e) => setIv({ ...iv, date: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Mode</label>
                  <select className={inputCls} value={iv.mode} onChange={(e) => setIv({ ...iv, mode: e.target.value })}>
                    <option value="">Select mode</option>
                    {INTERVIEW_MODES.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Interviewer</label>
                  <input className={inputCls} placeholder="Name / team" value={iv.interviewer} onChange={(e) => setIv({ ...iv, interviewer: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Notes</label>
                  <input className={inputCls} placeholder="Round, topics..." value={iv.notes} onChange={(e) => setIv({ ...iv, notes: e.target.value })} />
                </div>
                <div className="flex gap-2">
                  <button onClick={saveInterview} disabled={busy || !iv.date}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                    {app.interview?.date ? 'Save Changes' : 'Schedule Interview'}
                  </button>
                  {ivEditing && (
                    <button onClick={() => { setIvEditing(false); setIv({ date: app.interview?.date || '', mode: app.interview?.mode || '', interviewer: app.interview?.interviewer || '', notes: app.interview?.notes || '' }); }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Follow-up */}
          <div className={`${cardCls} p-5`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" /> Follow-up Reminder
            </h3>
            {app.followUpDate && (
              <p className={`text-sm font-medium mb-2 ${followUpOverdue ? 'text-red-600 dark:text-red-400' : followUpToday ? 'text-amber-600 dark:text-amber-400' : 'text-slate-700 dark:text-slate-200'}`}>
                {followUpOverdue ? 'Overdue — ' : followUpToday ? 'Due today — ' : 'Scheduled — '}
                {formatDate(app.followUpDate)}
              </p>
            )}
            <div className="flex gap-2">
              <input type="date" className={inputCls} value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
              <button onClick={saveFollowUp} disabled={busy}
                className="px-3 py-2 rounded-lg bg-slate-700 dark:bg-slate-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-500 disabled:opacity-50 transition-colors whitespace-nowrap">
                Save
              </button>
            </div>
            {app.followUpDate && (
              <button onClick={() => { setFollowUp(''); patch({ followUpDate: '' }, 'Follow-up cleared'); }} disabled={busy}
                className="mt-2 text-xs text-red-500 hover:text-red-600 font-medium">
                Clear follow-up
              </button>
            )}
            <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">In-app reminders only — shown on your dashboard.</p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete application?"
        message={`This will permanently delete the application for ${app.company} — ${app.role}.`}
        confirmLabel="Delete"
        busy={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

export default ApplicationDetail;
