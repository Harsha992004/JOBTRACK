import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// ---- Field mapping: backend schema <-> frontend shape ----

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
});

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
});

// ---- Jobs API ----

export const jobsApi = {
  list: async () => (await api.get('/jobs')).data.map(toFrontend),

  create: async (app) => toFrontend((await api.post('/jobs', toBackend(app))).data),

  update: async (app) =>
    toFrontend((await api.put(`/jobs/${app.id}`, toBackend(app))).data),

  remove: async (id) => api.delete(`/jobs/${id}`),
};

export default api;
