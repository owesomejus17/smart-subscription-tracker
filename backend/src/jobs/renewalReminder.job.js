import { Subscription } from '../models/subscription.model.js';
import { sendRenewalReminder } from '../services/email.service.js';
import { addBillingCycle, daysUntil } from '../utils/billing.js';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const endOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

/**
 * Roll any subscription whose renewal date has already passed forward by
 * whole billing cycles until it is in the future. Keeps nextRenewalDate
 * meaningful for recurring plans without requiring user intervention.
 * Runs as a cheap pre-pass before the reminder scan.
 */
async function rollElapsedRenewals() {
  const now = startOfDay();
  const elapsed = await Subscription.find({
    isArchived: false,
    nextRenewalDate: { $lt: now },
  }).select('billingCycle nextRenewalDate');

  let rolled = 0;
  for (const sub of elapsed) {
    let next = new Date(sub.nextRenewalDate);
    let guard = 0;
    while (next < now && guard < 600) {
      next = addBillingCycle(next, sub.billingCycle);
      guard += 1;
    }
    sub.nextRenewalDate = next;
    // A new cycle begins — allow a fresh reminder for it.
    sub.lastReminderSentAt = null;
    await sub.save();
    rolled += 1;
  }
  if (rolled) logger.info(`Rolled ${rolled} elapsed subscription(s) forward`);
}

/**
 * Core reminder routine. Finds subscriptions renewing exactly
 * `REMINDER_LEAD_DAYS` days from today, emails their owners, and records
 * lastReminderSentAt so a second run on the same day never double-sends.
 *
 * @returns {Promise<{scanned:number, sent:number, failed:number}>}
 */
export async function runRenewalReminders() {
  await rollElapsedRenewals();

  const leadDays = config.reminder.leadDays;
  const target = new Date();
  target.setDate(target.getDate() + leadDays);

  const windowStart = startOfDay(target);
  const windowEnd = endOfDay(target);
  const todayStart = startOfDay();

  // Populate the owner so we have name + email for the template.
  const due = await Subscription.find({
    isArchived: false,
    nextRenewalDate: { $gte: windowStart, $lte: windowEnd },
    $or: [{ lastReminderSentAt: null }, { lastReminderSentAt: { $lt: todayStart } }],
  }).populate('user', 'name email');

  let sent = 0;
  let failed = 0;

  for (const sub of due) {
    if (!sub.user?.email) continue;
    try {
      await sendRenewalReminder({
        to: sub.user.email,
        userName: sub.user.name,
        subscription: sub,
        daysUntilRenewal: daysUntil(sub.nextRenewalDate),
      });
      sub.lastReminderSentAt = new Date();
      await sub.save();
      sent += 1;
    } catch (err) {
      // One failed email must not abort the whole batch.
      failed += 1;
      logger.error(`Failed to send reminder for subscription ${sub._id}`, err);
    }
  }

  const stats = { scanned: due.length, sent, failed };
  logger.info('Renewal reminder run complete', stats);
  return stats;
}
