import { useState } from 'react';
import { JOB_TYPES, STATUSES } from '../data/applications';

const EMPTY_FORM = {
  company: '',
  role: '',
  location: '',
  salary: '',
  jobType: 'Full-time',
  appliedDate: new Date().toISOString().slice(0, 10),
  status: 'Applied',
  url: '',
};

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition';

const labelCls = 'block text-sm font-medium text-slate-700 mb-1.5';

function ApplicationForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.company.trim()) errs.company = 'Company name is required';
    if (!form.role.trim()) errs.role = 'Job role is required';
    if (!form.location.trim()) errs.location = 'Location is required';
    if (!form.appliedDate) errs.appliedDate = 'Application date is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({ ...form, id: initial?.id || crypto.randomUUID() });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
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
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          {initial ? 'Update Application' : 'Add Application'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ApplicationForm;
