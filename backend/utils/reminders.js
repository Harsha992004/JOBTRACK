import Job from '../models/Job.js';
import { mailConfigured, sendReminderEmail } from './mailer.js';

// Local-date key (YYYY-MM-DD) used for reminder deduplication
const dateKey = (d) => {
  const dt = new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// [start, end) of "tomorrow" in server-local time
const tomorrowRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 0, 0, 0, 0);
  return [start, end];
};

const alreadySent = (job, type, key) =>
  (job.reminderLog || []).some((r) => r.type === type && r.forDate === key);

/**
 * Find applications with an interview or follow-up scheduled for tomorrow
 * and email a reminder to the address stored on each application.
 * Each (type, date) reminder is sent at most once — tracked in reminderLog.
 */
export const checkAndSendReminders = async () => {
  if (!mailConfigured()) {
    console.log('Reminder check skipped — SMTP not configured.');
    return { sent: 0, skipped: 0 };
  }

  const [start, end] = tomorrowRange();
  const tomorrowKey = dateKey(start);

  const jobs = await Job.find({
    email: { $exists: true, $nin: [null, ''] },
    $or: [
      { 'interview.date': { $gte: start, $lt: end } },
      { followUpDate: { $gte: start, $lt: end } },
    ],
  });

  let sent = 0;
  let skipped = 0;

  for (const job of jobs) {
    const reminders = [];

    if (job.interview?.date && !alreadySent(job, 'interview', tomorrowKey)) {
      reminders.push({
        type: 'interview',
        when: job.interview.date,
        details: {
          mode: job.interview.mode,
          interviewer: job.interview.interviewer,
          notes: job.interview.notes,
          jobUrl: job.jobUrl,
        },
      });
    }

    if (job.followUpDate && !alreadySent(job, 'followup', tomorrowKey)) {
      reminders.push({
        type: 'followup',
        when: job.followUpDate,
        details: { notes: job.notes },
      });
    }

    let dirty = false;
    for (const r of reminders) {
      const ok = await sendReminderEmail(job.email, {
        type: r.type,
        company: job.companyName,
        role: job.jobRole,
        when: r.when,
        details: r.details,
      });
      if (ok) {
        job.reminderLog.push({ type: r.type, forDate: tomorrowKey, sentAt: new Date() });
        dirty = true;
        sent += 1;
      } else {
        skipped += 1;
      }
    }
    if (dirty) await job.save();
  }

  if (sent > 0) {
    console.log(`Reminder check: ${sent} email(s) sent for ${tomorrowKey}.`);
  } else {
    console.log(`Reminder check: nothing due for ${tomorrowKey}.`);
  }

  return { sent, skipped };
};

/**
 * Start the periodic reminder scheduler.
 * Runs once shortly after boot, then every `intervalMs` (default 1 hour).
 * Note: on platforms that sleep when idle (e.g. Render free tier), the
 * check also runs on every cold start, so reminders are still delivered
 * as long as the service wakes up during the day.
 */
export const startReminderScheduler = (intervalMs = 60 * 60 * 1000) => {
  const run = () =>
    checkAndSendReminders().catch((err) =>
      console.error('Reminder check failed:', err.message)
    );

  // First check 30s after boot (lets MongoDB connect), then hourly
  setTimeout(run, 30 * 1000).unref?.();
  setInterval(run, intervalMs).unref?.();
  console.log('Reminder scheduler started (hourly checks).');
};
