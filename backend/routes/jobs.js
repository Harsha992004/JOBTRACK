import express from 'express';
import mongoose from 'mongoose';
import Job from '../models/Job.js';

const router = express.Router();

const VALID_JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];
const VALID_STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_INTERVIEW_MODES = ['Online', 'Phone', 'In-person', 'Technical', 'HR'];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidDate = (v) => v !== undefined && v !== null && v !== '' && !isNaN(new Date(v).getTime());

const isValidEmail = (v) => v === undefined || v === null || v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const handleValidationError = (res, err) => {
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }
  return null;
};

// Fields the client may never write directly — managed server-side
const SERVER_MANAGED_FIELDS = ['statusHistory', 'statusNote', 'reminderLog', '_id', '__v'];

const sanitizeBody = (body) => {
  const clean = { ...body };
  SERVER_MANAGED_FIELDS.forEach((f) => delete clean[f]);
  return clean;
};

// Validate request body for create/full update (all required fields must be present)
const validateJob = (req, res, next) => {
  const { companyName, jobRole, location, applicationDate, jobType, status, jobUrl, priority, followUpDate, interview, email } = req.body;
  const errors = [];

  if (!companyName || !companyName.trim()) errors.push('companyName is required');
  if (!jobRole || !jobRole.trim()) errors.push('jobRole is required');
  if (!location || !location.trim()) errors.push('location is required');
  if (!applicationDate || isNaN(new Date(applicationDate).getTime()))
    errors.push('applicationDate must be a valid date');
  if (jobType && !VALID_JOB_TYPES.includes(jobType))
    errors.push(`jobType must be one of: ${VALID_JOB_TYPES.join(', ')}`);
  if (status && !VALID_STATUSES.includes(status))
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  if (jobUrl && jobUrl !== '' && !/^https?:\/\/.+/.test(jobUrl))
    errors.push('jobUrl must be a valid http(s) URL');
  if (priority && !VALID_PRIORITIES.includes(priority))
    errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
  if (followUpDate && !isValidDate(followUpDate))
    errors.push('followUpDate must be a valid date');
  if (interview?.mode && !VALID_INTERVIEW_MODES.includes(interview.mode))
    errors.push(`interview.mode must be one of: ${VALID_INTERVIEW_MODES.join(', ')}`);
  if (interview?.date && !isValidDate(interview.date))
    errors.push('interview.date must be a valid date');
  if (!isValidEmail(email)) errors.push('email must be a valid email address');

  if (errors.length) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  next();
};

// Validate partial update — only check fields that are present
const validatePatch = (req, res, next) => {
  const { jobType, status, jobUrl, priority, followUpDate, applicationDate, interview, tags, email } = req.body;
  const errors = [];

  if (applicationDate !== undefined && !isValidDate(applicationDate))
    errors.push('applicationDate must be a valid date');
  if (jobType !== undefined && !VALID_JOB_TYPES.includes(jobType))
    errors.push(`jobType must be one of: ${VALID_JOB_TYPES.join(', ')}`);
  if (status !== undefined && !VALID_STATUSES.includes(status))
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  if (jobUrl !== undefined && jobUrl !== '' && !/^https?:\/\/.+/.test(jobUrl))
    errors.push('jobUrl must be a valid http(s) URL');
  if (priority !== undefined && !VALID_PRIORITIES.includes(priority))
    errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
  if (followUpDate !== undefined && followUpDate !== null && !isValidDate(followUpDate))
    errors.push('followUpDate must be a valid date');
  if (interview?.mode !== undefined && interview.mode !== null && !VALID_INTERVIEW_MODES.includes(interview.mode))
    errors.push(`interview.mode must be one of: ${VALID_INTERVIEW_MODES.join(', ')}`);
  if (interview?.date !== undefined && interview.date !== null && !isValidDate(interview.date))
    errors.push('interview.date must be a valid date');
  if (tags !== undefined && !Array.isArray(tags))
    errors.push('tags must be an array of strings');
  if (!isValidEmail(email)) errors.push('email must be a valid email address');

  if (errors.length) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  next();
};

// Build the update document, appending to statusHistory when status changes
const buildStatusAwareUpdate = (existing, body) => {
  const update = { $set: sanitizeBody(body) };
  const newStatus = body.status;
  if (newStatus && newStatus !== existing.status) {
    update.$push = {
      statusHistory: {
        status: newStatus,
        changedAt: new Date(),
        note: body.statusNote || '',
      },
    };
    delete update.$set.statusNote;
  }
  return update;
};

// GET /api/jobs/stats — dashboard aggregates (must be registered before /:id)
router.get('/stats', async (req, res) => {
  try {
    const groupBy = (field, limit = null) => {
      const pipeline = [
        { $match: { [field]: { $nin: [null, ''] } } },
        { $group: { _id: `$${field}`, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ];
      if (limit) pipeline.push({ $limit: limit });
      return Job.aggregate(pipeline);
    };

    const [statusCounts, monthly, total, upcomingInterviews, followUpsDue, byCompany, bySource, byPriority] =
      await Promise.all([
        Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Job.aggregate([
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$applicationDate' } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: -1 } },
          { $limit: 12 },
        ]),
        Job.countDocuments(),
        Job.countDocuments({ 'interview.date': { $gte: new Date() } }),
        Job.countDocuments({
          followUpDate: { $ne: null, $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        }),
        groupBy('companyName', 10),
        groupBy('source'),
        groupBy('priority'),
      ]);

    const byStatus = VALID_STATUSES.reduce((acc, s) => {
      acc[s] = statusCounts.find((c) => c._id === s)?.count || 0;
      return acc;
    }, {});

    res.json({
      total,
      byStatus,
      monthly: [...monthly].reverse().map((m) => ({ month: m._id, count: m.count })),
      upcomingInterviews,
      followUpsDue,
      byCompany: byCompany.map((c) => ({ name: c._id, count: c.count })),
      bySource: bySource.map((c) => ({ name: c._id, count: c.count })),
      byPriority: byPriority.map((c) => ({ name: c._id, count: c.count })),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch statistics', error: err.message });
  }
});

// GET /api/jobs/export?format=csv|xlsx — export all applications (must be before /:id)
const EXPORT_COLUMNS = [
  ['Company', 'companyName'],
  ['Job Role', 'jobRole'],
  ['Location', 'location'],
  ['Salary', 'salary'],
  ['Job Type', 'jobType'],
  ['Application Date', 'applicationDate'],
  ['Status', 'status'],
  ['Job URL', 'jobUrl'],
  ['Source', 'source'],
  ['Priority', 'priority'],
  ['Tags', 'tags'],
  ['Follow-up Date', 'followUpDate'],
  ['Interview Date', 'interview.date'],
  ['Interview Mode', 'interview.mode'],
  ['Interviewer', 'interview.interviewer'],
  ['Interview Notes', 'interview.notes'],
  ['Status History', 'statusHistory'],
  ['Description', 'description'],
  ['Notes', 'notes'],
  ['Created At', 'createdAt'],
];

const getNested = (obj, path) =>
  path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

const formatCell = (job, path) => {
  if (path === 'tags') return (job.tags || []).join('; ');
  if (path === 'statusHistory') {
    return (job.statusHistory || [])
      .map((h) => `${h.status} @ ${new Date(h.changedAt).toISOString()}${h.note ? ` (${h.note})` : ''}`)
      .join(' | ');
  }
  const v = getNested(job, path);
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString();
  return String(v);
};

const escapeCsv = (v) => `"${String(v).replace(/"/g, '""')}"`;

router.get('/export', async (req, res) => {
  try {
    const format = (req.query.format || 'csv').toLowerCase();
    const jobs = await Job.find().sort({ applicationDate: -1 });
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === 'xlsx') {
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook();
      wb.creator = 'JobTrack';
      const ws = wb.addWorksheet('Applications');
      ws.columns = EXPORT_COLUMNS.map(([header]) => ({ header, key: header, width: 20 }));
      ws.getRow(1).font = { bold: true };
      jobs.forEach((job) => {
        const row = {};
        EXPORT_COLUMNS.forEach(([header, path]) => {
          row[header] = formatCell(job, path);
        });
        ws.addRow(row);
      });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="jobtrack-applications-${stamp}.xlsx"`);
      await wb.xlsx.write(res);
      return res.end();
    }

    // Default: CSV
    const header = EXPORT_COLUMNS.map(([h]) => escapeCsv(h)).join(',');
    const rows = jobs.map((job) =>
      EXPORT_COLUMNS.map(([, path]) => escapeCsv(formatCell(job, path))).join(',')
    );
    const csv = [header, ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="jobtrack-applications-${stamp}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: 'Failed to export applications', error: err.message });
  }
});

// GET /api/jobs — list applications
// Query params: q (search), status, from, to (applicationDate range),
// page & limit (opt-in pagination — without them returns a plain array for backwards compatibility)
router.get('/', async (req, res) => {
  try {
    const { q, status, source, priority, from, to, page, limit } = req.query;
    const filter = {};

    if (status && VALID_STATUSES.includes(status)) filter.status = status;
    if (source && source.trim()) filter.source = source.trim();
    if (priority && VALID_PRIORITIES.includes(priority)) filter.priority = priority;
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ companyName: rx }, { jobRole: rx }, { location: rx }];
    }
    if (isValidDate(from) || isValidDate(to)) {
      filter.applicationDate = {};
      if (isValidDate(from)) filter.applicationDate.$gte = new Date(from);
      if (isValidDate(to)) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.applicationDate.$lte = end;
      }
    }

    // Whitelisted sort fields — `sort=companyName` asc, `sort=-applicationDate` desc
    const SORTABLE = ['applicationDate', 'companyName', 'jobRole', 'location', 'status', 'salary', 'createdAt', 'updatedAt'];
    let sort = { applicationDate: -1, createdAt: -1 };
    if (req.query.sort) {
      const raw = String(req.query.sort);
      const desc = raw.startsWith('-');
      const field = desc ? raw.slice(1) : raw;
      if (SORTABLE.includes(field)) {
        sort = { [field]: desc ? -1 : 1 };
      }
    }

    if (page !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const [jobs, total] = await Promise.all([
        Job.find(filter).sort(sort).skip((pageNum - 1) * limitNum).limit(limitNum),
        Job.countDocuments(filter),
      ]);
      return res.json({
        jobs,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      });
    }

    const jobs = await Job.find(filter).sort(sort);
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch applications', error: err.message });
  }
});

// POST /api/jobs — create application
router.post('/', validateJob, async (req, res) => {
  try {
    const body = sanitizeBody(req.body);
    const status = body.status || 'Applied';
    const job = await Job.create({
      ...body,
      statusHistory: [{ status, changedAt: new Date(), note: '' }],
    });
    res.status(201).json(job);
  } catch (err) {
    const handled = handleValidationError(res, err);
    if (handled) return;
    res.status(500).json({ message: 'Failed to create application', error: err.message });
  }
});

// GET /api/jobs/:id — single application
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Application not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch application', error: err.message });
  }
});

// PUT /api/jobs/:id — full update (all required fields)
router.put('/:id', validateJob, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const existing = await Job.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ message: 'Application not found' });

    const update = buildStatusAwareUpdate(existing, req.body);
    const job = await Job.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    res.json(job);
  } catch (err) {
    const handled = handleValidationError(res, err);
    if (handled) return;
    res.status(500).json({ message: 'Failed to update application', error: err.message });
  }
});

// PATCH /api/jobs/:id — partial update
router.patch('/:id', validatePatch, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: 'No fields provided to update' });
    }
    const existing = await Job.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ message: 'Application not found' });

    const update = buildStatusAwareUpdate(existing, req.body);
    const job = await Job.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    res.json(job);
  } catch (err) {
    const handled = handleValidationError(res, err);
    if (handled) return;
    res.status(500).json({ message: 'Failed to update application', error: err.message });
  }
});

// DELETE /api/jobs/:id — delete application
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ message: 'Application not found' });
    res.json({ message: 'Application deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete application', error: err.message });
  }
});

export default router;
