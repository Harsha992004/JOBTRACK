import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../models/Job.js', () => ({
  default: { find: vi.fn() },
}));

vi.mock('../utils/mailer.js', () => ({
  mailConfigured: vi.fn(() => true),
  sendReminderEmail: vi.fn(() => Promise.resolve(true)),
}));

import Job from '../models/Job.js';
import { mailConfigured, sendReminderEmail } from '../utils/mailer.js';
import { checkAndSendReminders } from '../utils/reminders.js';

// Tomorrow at 10:00 local time
const tomorrowAt10 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d;
};

const makeJob = (overrides = {}) => ({
  email: 'candidate@example.com',
  companyName: 'TechNova',
  jobRole: 'Frontend Developer',
  jobUrl: 'https://example.com/job',
  notes: '',
  interview: { date: tomorrowAt10(), mode: 'Online', interviewer: 'Jane', notes: '' },
  followUpDate: null,
  reminderLog: [],
  save: vi.fn(() => Promise.resolve()),
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  mailConfigured.mockReturnValue(true);
  sendReminderEmail.mockResolvedValue(true);
});

describe('checkAndSendReminders', () => {
  it('sends an interview reminder for an event tomorrow', async () => {
    const job = makeJob();
    Job.find.mockResolvedValue([job]);

    const result = await checkAndSendReminders();

    expect(result.sent).toBe(1);
    expect(sendReminderEmail).toHaveBeenCalledWith(
      'candidate@example.com',
      expect.objectContaining({ type: 'interview', company: 'TechNova' })
    );
    expect(job.reminderLog).toHaveLength(1);
    expect(job.reminderLog[0].type).toBe('interview');
    expect(job.save).toHaveBeenCalled();
  });

  it('does not resend a reminder already logged for the same date', async () => {
    const job = makeJob();
    // Build the dedup key the same way the scheduler does
    const d = tomorrowAt10();
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    job.reminderLog = [{ type: 'interview', forDate: key, sentAt: new Date() }];
    Job.find.mockResolvedValue([job]);

    const result = await checkAndSendReminders();

    expect(result.sent).toBe(0);
    expect(sendReminderEmail).not.toHaveBeenCalled();
    expect(job.save).not.toHaveBeenCalled();
  });

  it('sends a follow-up reminder when followUpDate is tomorrow', async () => {
    const job = makeJob({
      interview: { date: null, mode: null, interviewer: '', notes: '' },
      followUpDate: tomorrowAt10(),
    });
    Job.find.mockResolvedValue([job]);

    const result = await checkAndSendReminders();

    expect(result.sent).toBe(1);
    expect(sendReminderEmail).toHaveBeenCalledWith(
      'candidate@example.com',
      expect.objectContaining({ type: 'followup' })
    );
  });

  it('skips everything when SMTP is not configured', async () => {
    mailConfigured.mockReturnValue(false);
    Job.find.mockResolvedValue([makeJob()]);

    const result = await checkAndSendReminders();

    expect(result).toEqual({ sent: 0, skipped: 0 });
    expect(Job.find).not.toHaveBeenCalled();
    expect(sendReminderEmail).not.toHaveBeenCalled();
  });

  it('does not send when the job has no email', async () => {
    // The DB query filters these out — simulate empty result
    Job.find.mockResolvedValue([]);

    const result = await checkAndSendReminders();

    expect(result.sent).toBe(0);
    expect(sendReminderEmail).not.toHaveBeenCalled();
  });
});
