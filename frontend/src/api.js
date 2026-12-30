import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// ---- Field mapping: backend schema <-> frontend shape ----

const EMPTY_INTERVIEW = { date: '', mode: '', interviewer: '', notes: '' };

const mapInterview = (iv) =>
  iv
    ? {
        date: iv.date ? iv.date.slice(0, 16) : '',
        mode: iv.mode || '',
        interviewer: iv.interviewer || '',
        notes: iv.notes || '',
      }
    : { ...EMPTY_INTERVIEW };

export const toFrontend = (job) => ({
  id: job._id,
  company: job.companyName,
  role: job.jobRole,
  location: job.location,
  salary: job.salary || '',
  jobType: job.jobType,
  appliedDate: job.applicationDate ? job.applicationDate.slice(0, 10) : '',
  status: job.status,
  url: job.jobUrl || '',
  description: job.description || '',
  source: job.source || '',
  priority: job.priority || 'Medium',
  tags: job.tags || [],
  notes: job.notes || '',
  email: job.email || '',
  followUpDate: job.followUpDate ? job.followUpDate.slice(0, 10) : '',
  interview: mapInterview(job.interview),
  statusHistory: job.statusHistory || [],
});

// Full-object mapping for POST/PUT
export const toBackend = (app) => ({
  companyName: app.company,
  jobRole: app.role,
  location: app.location,
  salary: app.salary || '',
  jobType: app.jobType,
  applicationDate: app.appliedDate,
  status: app.status,
  jobUrl: app.url || '',
  description: app.description || '',
  source: app.source || '',
  priority: app.priority || 'Medium',
  tags: Array.isArray(app.tags) ? app.tags : [],
  notes: app.notes || '',
  email: app.email || '',
  followUpDate: app.followUpDate || null,
  interview: app.interview?.date
    ? {
        date: new Date(app.interview.date).toISOString(),
        mode: app.interview.mode || null,
        interviewer: app.interview.interviewer || '',
        notes: app.interview.notes || '',
      }
    : { date: null, mode: null, interviewer: '', notes: '' },
});

// Partial mapping for PATCH — only includes keys that are present
export const toBackendPartial = (partial) => {
  const out = {};
  const map = {
    company: 'companyName',
    role: 'jobRole',
    url: 'jobUrl',
    appliedDate: 'applicationDate',
    followUpDate: 'followUpDate',
  };
  for (const [fe, be] of Object.entries(map)) {
    if (partial[fe] !== undefined) out[be] = partial[fe] || null;
  }
  for (const f of ['location', 'salary', 'jobType', 'status', 'description', 'source', 'priority', 'notes', 'email']) {
    if (partial[f] !== undefined) out[f] = partial[f];
  }
  if (partial.tags !== undefined) out.tags = Array.isArray(partial.tags) ? partial.tags : [];
  if (partial.interview !== undefined) {
    out.interview = partial.interview?.date
      ? {
          date: new Date(partial.interview.date).toISOString(),
          mode: partial.interview.mode || null,
          interviewer: partial.interview.interviewer || '',
          notes: partial.interview.notes || '',
        }
      : { date: null, mode: null, interviewer: '', notes: '' };
  }
  if (partial.statusNote !== undefined) out.statusNote = partial.statusNote;
  return out;
};

// ---- Jobs API ----

export const jobsApi = {
  // Full list (dashboard) — plain array
  list: async () => (await api.get('/jobs')).data.map(toFrontend),

  // Paginated/filtered search — returns { jobs, total, page, limit, totalPages }
  search: async (params = {}) => {
    const { data } = await api.get('/jobs', { params });
    return { ...data, jobs: data.jobs.map(toFrontend) };
  },

  stats: async () => (await api.get('/jobs/stats')).data,

  get: async (id) => toFrontend((await api.get(`/jobs/${id}`)).data),

  create: async (app) => toFrontend((await api.post('/jobs', toBackend(app))).data),

  update: async (app) =>
    toFrontend((await api.put(`/jobs/${app.id}`, toBackend(app))).data),

  patch: async (id, partial) =>
    toFrontend((await api.patch(`/jobs/${id}`, toBackendPartial(partial))).data),

  remove: async (id) => api.delete(`/jobs/${id}`),

  // Download export file (csv | xlsx)
  exportFile: async (format = 'csv') => {
    const res = await api.get('/jobs/export', {
      params: { format },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobtrack-applications.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export default api;
