import { useState } from 'react';
import { JOB_TYPES, STATUSES, SOURCES, PRIORITIES, INTERVIEW_MODES } from '../data/applications';

const EMPTY_INTERVIEW = { date: '', mode: '', interviewer: '', notes: '' };

const EMPTY_FORM = {
  company: '',
  role: '',
  location: '',
  salary: '',
  jobType: 'Full-time',
  appliedDate: new Date().toISOString().slice(0, 10),
  status: 'Applied',
  url: '',
  description: '',
  source: '',
  priority: 'Medium',
  tags: [],
  notes: '',
  email: '',
  followUpDate: '',
  interview: { ...EMPTY_INTERVIEW },
};

const inputCls =
  'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition';

const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5';

function ApplicationForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => {
    if (!initial) return EMPTY_FORM;
    return {
      ...EMPTY_FORM,
      ...initial,
      tags: Array.isArray(initial.tags) ? initial.tags : [],
      interview: { ...EMPTY_INTERVIEW, ...(initial.interview || {}) },
    };
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setInterview = (field) => (e) =>
    setForm((f) => ({ ...f, interview: { ...f.interview, [field]: e.target.value } }));

  const setTags = (e) => {
    const tags = e.target.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    setForm((f) => ({ ...f, tags }));
  };

  const validate = () => {
    const errs = {};
    if (!form.company.trim()) errs.company = 'Company name is required';
    if (!form.role.trim()) errs.role = 'Job role is required';
    if (!form.location.trim()) errs.location = 'Location is required';
    if (!form.appliedDate) errs.appliedDate = 'Application date is required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email address';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        id: initial?.id || crypto.randomUUID(),
        tags: form.tags.map((t) => t.trim()).filter(Boolean),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hasInterview = !!form.interview?.date;

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>Company Name *</label>
          <input className={inputCls} placeholder="e.g. TechNova" value={form.company} onChange={set('company')} />
          {errors.company && <p className="mt-1 text-xs text-red-500">{errors.company}</p>}
        </div>
        <div>
          <label className={labelCls}>Job Role *</label>
          <input className={inputCls} placeholder="e.g. Frontend Developer" value={form.role} onChange={set('role')} />
          {errors.role && <p className="mt-1 text-xs text-red-500">{errors.role}</p>}
        </div>
        <div>
          <label className={labelCls}>Location *</label>
          <input className={inputCls} placeholder="e.g. Bengaluru, India or Remote" value={form.location} onChange={set('location')} />
          {errors.location && <p className="mt-1 text-xs text-red-500">{errors.location}</p>}
        </div>
        <div>
          <label className={labelCls}>Salary</label>
          <input className={inputCls} placeholder="e.g. ₹12,00,000" value={form.salary} onChange={set('salary')} />
        </div>
        <div>
          <label className={labelCls}>Job Type</label>
          <select className={inputCls} value={form.jobType} onChange={set('jobType')}>
            {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select className={inputCls} value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Application Date *</label>
          <input type="date" className={inputCls} value={form.appliedDate} onChange={set('appliedDate')} />
          {errors.appliedDate && <p className="mt-1 text-xs text-red-500">{errors.appliedDate}</p>}
        </div>
        <div>
          <label className={labelCls}>Job URL</label>
          <input type="url" className={inputCls} placeholder="https://..." value={form.url} onChange={set('url')} />
        </div>
        <div>
          <label className={labelCls}>Source</label>
          <select className={inputCls} value={form.source} onChange={set('source')}>
            <option value="">Select source</option>
            {SOURCES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Priority</label>
          <select className={inputCls} value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Email <span className="text-slate-400 font-normal">(for interview/follow-up reminders)</span></label>
          <input type="email" className={inputCls} placeholder="you@example.com" value={form.email} onChange={set('email')} />
          {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
        </div>
        <div>
          <label className={labelCls}>Follow-up Date</label>
          <input type="date" className={inputCls} value={form.followUpDate || ''} onChange={set('followUpDate')} />
        </div>
        <div>
          <label className={labelCls}>Tags <span className="text-slate-400 font-normal">(comma separated)</span></label>
          <input className={inputCls} placeholder="e.g. react, remote, fintech" value={form.tags.join(', ')} onChange={setTags} />
        </div>
      </div>

      <div className="mt-5">
        <label className={labelCls}>Description</label>
        <textarea className={`${inputCls} min-h-[80px] resize-y`} placeholder="Job description, requirements, notes..." value={form.description} onChange={set('description')} />
      </div>

      <div className="mt-5">
        <label className={labelCls}>Personal Notes</label>
        <textarea className={`${inputCls} min-h-[60px] resize-y`} placeholder="Reminders, contacts, prep notes..." value={form.notes} onChange={set('notes')} />
      </div>

      {/* Interview scheduling */}
      <div className="mt-6 border-t border-slate-200 dark:border-slate-700 pt-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Interview Details {hasInterview && <span className="text-xs font-normal text-indigo-500">(scheduled)</span>}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={labelCls}>Interview Date & Time</label>
            <input type="datetime-local" className={inputCls} value={form.interview.date} onChange={setInterview('date')} />
          </div>
          <div>
            <label className={labelCls}>Mode</label>
            <select className={inputCls} value={form.interview.mode} onChange={setInterview('mode')}>
              <option value="">Select mode</option>
              {INTERVIEW_MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Interviewer Name</label>
            <input className={inputCls} placeholder="e.g. Jane Doe, HR" value={form.interview.interviewer} onChange={setInterview('interviewer')} />
          </div>
          <div>
            <label className={labelCls}>Interview Notes</label>
            <input className={inputCls} placeholder="e.g. Round 1 - Technical" value={form.interview.notes} onChange={setInterview('notes')} />
          </div>
        </div>
        {hasInterview && (
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, interview: { ...EMPTY_INTERVIEW } }))}
            className="mt-3 text-xs text-red-500 hover:text-red-600 font-medium"
          >
            Clear interview details
          </button>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {submitting ? 'Saving...' : initial ? 'Update Application' : 'Add Application'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ApplicationForm;
