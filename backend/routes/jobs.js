import express from 'express';
import mongoose from 'mongoose';
import Job from '../models/Job.js';

const router = express.Router();

const VALID_JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];
const VALID_STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

// Validate request body for create/update
const validateJob = (req, res, next) => {
  const { companyName, jobRole, location, applicationDate, jobType, status, jobUrl } = req.body;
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

  if (errors.length) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  next();
};

// GET /api/jobs — all applications
router.get('/', async (req, res) => {
  try {
    const jobs = await Job.find().sort({ applicationDate: -1, createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch applications', error: err.message });
  }
});

// POST /api/jobs — create application
router.post('/', validateJob, async (req, res) => {
  try {
    const job = await Job.create(req.body);
    res.status(201).json(job);
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: Object.values(err.errors).map((e) => e.message),
      });
    }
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

// PUT /api/jobs/:id — update application
router.put('/:id', validateJob, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!job) return res.status(404).json({ message: 'Application not found' });
    res.json(job);
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: Object.values(err.errors).map((e) => e.message),
      });
    }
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
