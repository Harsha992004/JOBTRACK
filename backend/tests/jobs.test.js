import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';

// Mock the Mongoose model — no database required
vi.mock('../models/Job.js', () => ({
  default: {
    find: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    aggregate: vi.fn(),
    countDocuments: vi.fn(),
  },
}));

import app from '../app.js';
import Job from '../models/Job.js';

const VALID_ID = '507f1f77bcf86cd799439011';

const sampleJob = {
  _id: VALID_ID,
  companyName: 'TechNova',
  jobRole: 'Frontend Developer',
  location: 'Bengaluru',
  salary: '₹12,00,000',
  jobType: 'Full-time',
  applicationDate: '2026-12-01T00:00:00.000Z',
  status: 'Applied',
  jobUrl: 'https://example.com/job',
  description: '',
  statusHistory: [{ status: 'Applied', changedAt: '2026-12-01T00:00:00.000Z', note: '' }],
  priority: 'Medium',
  tags: [],
  notes: '',
};

const validBody = {
  companyName: 'TechNova',
  jobRole: 'Frontend Developer',
  location: 'Bengaluru',
  applicationDate: '2026-12-01',
  status: 'Applied',
};

// Thenable query mock: await query() resolves `result`; supports .sort().skip().limit()
const makeQuery = (result) => {
  const q = {};
  q.sort = vi.fn(() => q);
  q.skip = vi.fn(() => q);
  q.limit = vi.fn(() => Promise.resolve(result));
  q.then = (onF, onR) => Promise.resolve(result).then(onF, onR);
  return q;
};

// findById must support both `await Job.findById(id)` and `Job.findById(id).lean()`
const makeFindByIdResult = (doc) => {
  const p = Promise.resolve(doc);
  p.lean = vi.fn(() => Promise.resolve(doc));
  return p;
};

beforeAll(async () => {
  // Warm the exceljs dynamic import so the XLSX export test isn't timed by module load
  await import('exceljs');
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Health & misc', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Route not found');
  });
});

describe('GET /api/jobs', () => {
  it('returns an array of applications (backwards compatible)', async () => {
    Job.find.mockReturnValue(makeQuery([sampleJob]));
    const res = await request(app).get('/api/jobs');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].companyName).toBe('TechNova');
  });

  it('applies search and status filters', async () => {
    Job.find.mockReturnValue(makeQuery([]));
    await request(app).get('/api/jobs?q=tech&status=Applied');
    const filter = Job.find.mock.calls[0][0];
    expect(filter.status).toBe('Applied');
    expect(filter.$or).toHaveLength(3);
    expect(filter.$or[0].companyName).toBeInstanceOf(RegExp);
  });

  it('escapes regex special characters in q', async () => {
    Job.find.mockReturnValue(makeQuery([]));
    await request(app).get('/api/jobs?q=a.b*c');
    const rx = Job.find.mock.calls[0][0].$or[0].companyName;
    expect(rx.test('a.b*c')).toBe(true);
    expect(rx.test('axbyc')).toBe(false);
  });

  it('returns paginated shape when page param is present', async () => {
    Job.find.mockReturnValue(makeQuery([sampleJob]));
    Job.countDocuments.mockResolvedValue(42);
    const res = await request(app).get('/api/jobs?page=2&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.jobs).toHaveLength(1);
    expect(res.body.total).toBe(42);
    expect(res.body.page).toBe(2);
    expect(res.body.limit).toBe(10);
    expect(res.body.totalPages).toBe(5);
  });
});

describe('GET /api/jobs sorting & export', () => {
  it('applies whitelisted sort param', async () => {
    Job.find.mockReturnValue(makeQuery([]));
    await request(app).get('/api/jobs?sort=companyName');
    expect(Job.find.mock.calls[0][0]).toEqual({});
    // sort is applied via .sort() on the query
    const q = Job.find.mock.results[0].value;
    expect(q.sort).toHaveBeenCalledWith({ companyName: 1 });
  });

  it('ignores non-whitelisted sort fields', async () => {
    Job.find.mockReturnValue(makeQuery([]));
    await request(app).get('/api/jobs?sort=password');
    const q = Job.find.mock.results[0].value;
    expect(q.sort).toHaveBeenCalledWith({ applicationDate: -1, createdAt: -1 });
  });

  it('exports CSV with headers and rows', async () => {
    Job.find.mockReturnValue(makeQuery([sampleJob]));
    const res = await request(app).get('/api/jobs/export?format=csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('.csv');
    expect(res.text).toContain('"Company","Job Role"');
    expect(res.text).toContain('TechNova');
  });

  it('exports XLSX', async () => {
    Job.find.mockReturnValue(makeQuery([sampleJob]));
    const res = await request(app).get('/api/jobs/export?format=xlsx');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
    expect(res.headers['content-disposition']).toContain('.xlsx');
  });
});

describe('POST /api/jobs', () => {
  it('creates an application and seeds statusHistory', async () => {
    Job.create.mockResolvedValue(sampleJob);
    const res = await request(app).post('/api/jobs').send(validBody);
    expect(res.status).toBe(201);
    const created = Job.create.mock.calls[0][0];
    expect(created.statusHistory).toHaveLength(1);
    expect(created.statusHistory[0].status).toBe('Applied');
  });

  it('rejects missing required fields', async () => {
    const res = await request(app).post('/api/jobs').send({ jobRole: 'Dev' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('companyName is required');
  });

  it('rejects invalid status enum', async () => {
    const res = await request(app).post('/api/jobs').send({ ...validBody, status: 'Bogus' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0]).toMatch(/status must be one of/);
  });

  it('rejects invalid priority', async () => {
    const res = await request(app).post('/api/jobs').send({ ...validBody, priority: 'Urgent' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0]).toMatch(/priority must be one of/);
  });
});

describe('GET /api/jobs/stats', () => {
  it('returns dashboard aggregates', async () => {
    Job.aggregate
      .mockResolvedValueOnce([
        { _id: 'Applied', count: 3 },
        { _id: 'Interview', count: 2 },
      ])
      .mockResolvedValueOnce([{ _id: '2026-12', count: 5 }])
      .mockResolvedValueOnce([{ _id: 'TechNova', count: 4 }])
      .mockResolvedValueOnce([{ _id: 'LinkedIn', count: 3 }])
      .mockResolvedValueOnce([{ _id: 'High', count: 2 }]);
    Job.countDocuments.mockImplementation((filter) => {
      if (filter === undefined) return Promise.resolve(5);
      if (filter['interview.date']) return Promise.resolve(2);
      if (filter.followUpDate) return Promise.resolve(1);
      return Promise.resolve(0);
    });

    const res = await request(app).get('/api/jobs/stats');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(5);
    expect(res.body.byStatus.Applied).toBe(3);
    expect(res.body.byStatus.Interview).toBe(2);
    expect(res.body.byStatus.Selected).toBe(0);
    expect(res.body.monthly).toEqual([{ month: '2026-12', count: 5 }]);
    expect(res.body.upcomingInterviews).toBe(2);
    expect(res.body.followUpsDue).toBe(1);
    expect(res.body.byCompany).toEqual([{ name: 'TechNova', count: 4 }]);
    expect(res.body.bySource).toEqual([{ name: 'LinkedIn', count: 3 }]);
    expect(res.body.byPriority).toEqual([{ name: 'High', count: 2 }]);
  });
});

describe('GET /api/jobs/:id', () => {
  it('returns a single application', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult(sampleJob));
    const res = await request(app).get(`/api/jobs/${VALID_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.companyName).toBe('TechNova');
  });

  it('rejects invalid ObjectId', async () => {
    const res = await request(app).get('/api/jobs/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid application ID');
  });

  it('returns 404 for missing document', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult(null));
    const res = await request(app).get(`/api/jobs/${VALID_ID}`);
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/jobs/:id', () => {
  it('full-updates and appends to statusHistory on status change', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult({ ...sampleJob, status: 'Applied' }));
    Job.findByIdAndUpdate.mockResolvedValue({ ...sampleJob, status: 'Interview' });

    const res = await request(app)
      .put(`/api/jobs/${VALID_ID}`)
      .send({ ...validBody, status: 'Interview' });

    expect(res.status).toBe(200);
    const update = Job.findByIdAndUpdate.mock.calls[0][1];
    expect(update.$set.status).toBe('Interview');
    expect(update.$push.statusHistory.status).toBe('Interview');
    expect(update.$push.statusHistory.changedAt).toBeInstanceOf(Date);
  });

  it('does not append history when status is unchanged', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult(sampleJob));
    Job.findByIdAndUpdate.mockResolvedValue(sampleJob);

    await request(app).put(`/api/jobs/${VALID_ID}`).send(validBody);
    const update = Job.findByIdAndUpdate.mock.calls[0][1];
    expect(update.$push).toBeUndefined();
  });
});

describe('PATCH /api/jobs/:id', () => {
  it('partial-updates only provided fields', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult(sampleJob));
    Job.findByIdAndUpdate.mockResolvedValue({ ...sampleJob, priority: 'High' });

    const res = await request(app)
      .patch(`/api/jobs/${VALID_ID}`)
      .send({ priority: 'High' });

    expect(res.status).toBe(200);
    const update = Job.findByIdAndUpdate.mock.calls[0][1];
    expect(update.$set).toEqual({ priority: 'High' });
    expect(update.$push).toBeUndefined();
  });

  it('appends statusHistory when status changes via PATCH', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult(sampleJob));
    Job.findByIdAndUpdate.mockResolvedValue({ ...sampleJob, status: 'Rejected' });

    await request(app).patch(`/api/jobs/${VALID_ID}`).send({ status: 'Rejected' });
    const update = Job.findByIdAndUpdate.mock.calls[0][1];
    expect(update.$push.statusHistory.status).toBe('Rejected');
  });

  it('rejects empty body', async () => {
    const res = await request(app).patch(`/api/jobs/${VALID_ID}`).send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/No fields provided/);
  });

  it('rejects invalid enum in partial update', async () => {
    const res = await request(app).patch(`/api/jobs/${VALID_ID}`).send({ priority: 'Critical' });
    expect(res.status).toBe(400);
  });

  it('strips client-supplied statusHistory', async () => {
    Job.findById.mockReturnValue(makeFindByIdResult(sampleJob));
    Job.findByIdAndUpdate.mockResolvedValue(sampleJob);

    await request(app)
      .patch(`/api/jobs/${VALID_ID}`)
      .send({ notes: 'hi', statusHistory: [{ status: 'Selected' }] });
    const update = Job.findByIdAndUpdate.mock.calls[0][1];
    expect(update.$set.statusHistory).toBeUndefined();
    expect(update.$set.notes).toBe('hi');
  });
});

describe('DELETE /api/jobs/:id', () => {
  it('deletes an application', async () => {
    Job.findByIdAndDelete.mockResolvedValue(sampleJob);
    const res = await request(app).delete(`/api/jobs/${VALID_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Application deleted');
  });

  it('returns 404 when document does not exist', async () => {
    Job.findByIdAndDelete.mockResolvedValue(null);
    const res = await request(app).delete(`/api/jobs/${VALID_ID}`);
    expect(res.status).toBe(404);
  });
});
