import mongoose from 'mongoose';

const VALID_STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];
const VALID_JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_INTERVIEW_MODES = ['Online', 'Phone', 'In-person', 'Technical', 'HR'];

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: VALID_STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    date: { type: Date, default: null },
    mode: {
      type: String,
      enum: [...VALID_INTERVIEW_MODES, null],
      default: null,
    },
    interviewer: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

// Record of reminder emails already sent — prevents duplicate sends
const reminderLogEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['interview', 'followup'],
      required: true,
    },
    // Local date (YYYY-MM-DD) the reminder was for
    forDate: { type: String, required: true },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    salary: {
      type: String,
      trim: true,
      default: '',
    },
    jobType: {
      type: String,
      enum: VALID_JOB_TYPES,
      default: 'Full-time',
    },
    applicationDate: {
      type: Date,
      required: [true, 'Application date is required'],
    },
    status: {
      type: String,
      enum: VALID_STATUSES,
      default: 'Applied',
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || /^https?:\/\/.+/.test(v),
        message: 'Job URL must be a valid http(s) link',
      },
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    // ---- JobTrack 2.0 fields (all optional — existing docs unaffected) ----
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    interview: {
      type: interviewSchema,
      default: () => ({}),
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    source: {
      type: String,
      trim: true,
      default: '',
    },
    priority: {
      type: String,
      enum: VALID_PRIORITIES,
      default: 'Medium',
    },
    tags: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    // ---- Email reminders (JobTrack notifications) ----
    email: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        message: 'Email must be a valid email address',
      },
    },
    reminderLog: {
      type: [reminderLogEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Indexes for search, filtering, sorting and upcoming-interview queries
jobSchema.index({ applicationDate: -1 });
jobSchema.index({ status: 1 });
jobSchema.index({ followUpDate: 1 });
jobSchema.index({ 'interview.date': 1 });
jobSchema.index({ companyName: 'text', jobRole: 'text', location: 'text' });

export default mongoose.model('Job', jobSchema);
