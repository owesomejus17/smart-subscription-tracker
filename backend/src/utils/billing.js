/**
 * Billing-cycle helpers shared by the model, controllers and cron worker.
 * Centralising the maths keeps "monthly normalised cost" identical
 * everywhere it is computed.
 */

export const BILLING_CYCLES = Object.freeze(['weekly', 'monthly', 'quarterly', 'yearly']);

/** How many times a cycle bills within a single month (for normalisation). */
const MONTHLY_FACTOR = Object.freeze({
  weekly: 52 / 12, // ~4.333 billings per month
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
});

/**
 * Normalise any billing cycle cost to an equivalent monthly amount.
 * @param {number} cost
 * @param {string} billingCycle
 * @returns {number} monthly-equivalent cost
 */
export function toMonthlyCost(cost, billingCycle) {
  const factor = MONTHLY_FACTOR[billingCycle];
  if (factor === undefined) return cost;
  return cost * factor;
}

/**
 * Advance a renewal date by exactly one billing cycle. Used to roll a
 * subscription's nextRenewalDate forward once it has elapsed.
 * @param {Date} date
 * @param {string} billingCycle
 * @returns {Date}
 */
export function addBillingCycle(date, billingCycle) {
  const next = new Date(date);
  switch (billingCycle) {
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
    default:
      break;
  }
  return next;
}

/** Whole days from `from` until `to` (negative if `to` is in the past). */
export function daysUntil(to, from = new Date()) {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / MS_PER_DAY);
}
