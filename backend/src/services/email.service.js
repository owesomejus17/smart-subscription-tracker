import nodemailer from 'nodemailer';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Lazily-created singleton transporter. Created on first use so the web
 * process doesn't open an SMTP connection it may never need, while the
 * cron worker reuses one connection across all reminders in a run.
 */
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!config.mail.host || !config.mail.user) {
    logger.warn('SMTP is not configured — emails will be logged instead of sent.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.secure,
    auth: { user: config.mail.user, pass: config.mail.pass },
  });

  return transporter;
}

const escapeHtml = (str = '') =>
  String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

const formatMoney = (amount, currency = 'INR') => {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/** Clean, responsive, table-based HTML email (renders across mail clients). */
function renewalReminderTemplate({ userName, subscription, daysUntilRenewal }) {
  const { name, cost, currency, billingCycle, nextRenewalDate, paymentMethod } = subscription;
  const when = daysUntilRenewal === 0 ? 'today' : `in ${daysUntilRenewal} day${daysUntilRenewal === 1 ? '' : 's'}`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#0f172a;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#1e293b;border-radius:16px;overflow:hidden;">
        <tr><td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:28px 32px;">
          <h1 style="margin:0;color:#fff;font-size:20px;">Smart Subscription Tracker</h1>
          <p style="margin:6px 0 0;color:#e0e7ff;font-size:14px;">Renewal reminder</p>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 16px;color:#e2e8f0;font-size:16px;">Hi ${escapeHtml(userName)},</p>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;line-height:1.6;">
            Your subscription to <strong style="color:#fff;">${escapeHtml(name)}</strong>
            renews <strong style="color:#a5b4fc;">${when}</strong> on
            <strong style="color:#fff;">${formatDate(nextRenewalDate)}</strong>.
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;border-radius:12px;padding:8px;">
            ${row('Amount', formatMoney(cost, currency))}
            ${row('Billing cycle', billingCycle.charAt(0).toUpperCase() + billingCycle.slice(1))}
            ${row('Payment method', paymentMethod || '—')}
          </table>
          <p style="margin:24px 0 0;color:#64748b;font-size:13px;line-height:1.6;">
            No longer using ${escapeHtml(name)}? Mark it as "Unused" in your dashboard and we'll
            help you spot cancellation savings.
          </p>
        </td></tr>
        <tr><td style="padding:20px 32px;background:#0f172a;border-top:1px solid #334155;">
          <p style="margin:0;color:#475569;font-size:12px;">You're receiving this because you enabled renewal reminders.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function row(label, value) {
  return `<tr>
    <td style="padding:12px 16px;color:#64748b;font-size:14px;">${escapeHtml(label)}</td>
    <td style="padding:12px 16px;color:#e2e8f0;font-size:14px;text-align:right;font-weight:600;">${escapeHtml(value)}</td>
  </tr>`;
}

/**
 * Send a renewal reminder. Returns true on success. When SMTP is not
 * configured the email is logged (useful in dev) and treated as "sent".
 */
export async function sendRenewalReminder({ to, userName, subscription, daysUntilRenewal }) {
  const html = renewalReminderTemplate({ userName, subscription, daysUntilRenewal });
  const subject = `⏰ ${subscription.name} renews ${
    daysUntilRenewal === 0 ? 'today' : `in ${daysUntilRenewal} day${daysUntilRenewal === 1 ? '' : 's'}`
  }`;

  const tx = getTransporter();
  if (!tx) {
    logger.info(`[email:dev] To ${to} — ${subject}`);
    return true;
  }

  const info = await tx.sendMail({ from: config.mail.from, to, subject, html });
  logger.info(`Reminder email sent to ${to}`, { messageId: info.messageId });
  return true;
}

/** Verify SMTP connectivity at worker startup (best-effort). */
export async function verifyEmailTransport() {
  const tx = getTransporter();
  if (!tx) return false;
  try {
    await tx.verify();
    logger.info('SMTP transport verified');
    return true;
  } catch (err) {
    logger.error('SMTP verification failed', err);
    return false;
  }
}
