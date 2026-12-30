import nodemailer from 'nodemailer';

// SMTP configuration comes entirely from environment variables —
// no credentials are stored in source. If SMTP_USER is not set the
// mailer is disabled and reminders are skipped with a warning.
const isConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const transporter = isConfigured()
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

export const mailConfigured = () => transporter !== null;

const FROM = process.env.EMAIL_FROM || process.env.SMTP_USER || 'JobTrack <no-reply@jobtrack.local>';

const formatWhen = (date) =>
  date
    ? new Date(date).toLocaleString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

/**
 * Send a reminder email for an upcoming interview or follow-up.
 * @param {string} to recipient email
 * @param {{type:'interview'|'followup', company:string, role:string, when:Date|string, details?:object}} reminder
 */
export const sendReminderEmail = async (to, reminder) => {
  if (!transporter) {
    console.warn('SMTP not configured — skipping reminder email to', to);
    return false;
  }

  const whenText = formatWhen(reminder.when) || 'tomorrow';
  const isInterview = reminder.type === 'interview';
  const subject = isInterview
    ? `Reminder: Interview tomorrow — ${reminder.company}`
    : `Reminder: Follow-up due tomorrow — ${reminder.company}`;

  const lines = [
    `Hi,`,
    ``,
    isInterview
      ? `This is a reminder that you have an interview scheduled TOMORROW for your application at ${reminder.company} (${reminder.role}).`
      : `This is a reminder that a follow-up is due TOMORROW for your application at ${reminder.company} (${reminder.role}).`,
    ``,
    `When: ${whenText}`,
  ];

  if (isInterview && reminder.details) {
    const d = reminder.details;
    if (d.mode) lines.push(`Mode: ${d.mode}`);
    if (d.interviewer) lines.push(`Interviewer: ${d.interviewer}`);
    if (d.notes) lines.push(`Notes: ${d.notes}`);
    if (d.jobUrl) lines.push(`Job posting: ${d.jobUrl}`);
  } else if (!isInterview && reminder.details?.notes) {
    lines.push(`Notes: ${reminder.details.notes}`);
  }

  lines.push(``, `— JobTrack`);

  try {
    await transporter.sendMail({
      from: FROM,
      to,
      subject,
      text: lines.join('\n'),
    });
    return true;
  } catch (err) {
    console.error('Failed to send reminder email:', err.message);
    return false;
  }
};
