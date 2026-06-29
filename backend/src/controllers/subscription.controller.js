import mongoose from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { Subscription } from '../models/subscription.model.js';
import { addBillingCycle } from '../utils/billing.js';

const WEEKLY_TO_MONTHLY = 52 / 12;

/**
 * Aggregation expression that normalises any billing cycle to a
 * monthly-equivalent cost. Kept in one place so analytics and the
 * `monthlyCost` virtual stay consistent.
 */
const monthlyCostExpr = {
  $switch: {
    branches: [
      { case: { $eq: ['$billingCycle', 'weekly'] }, then: { $multiply: ['$cost', WEEKLY_TO_MONTHLY] } },
      { case: { $eq: ['$billingCycle', 'monthly'] }, then: '$cost' },
      { case: { $eq: ['$billingCycle', 'quarterly'] }, then: { $divide: ['$cost', 3] } },
      { case: { $eq: ['$billingCycle', 'yearly'] }, then: { $divide: ['$cost', 12] } },
    ],
    default: '$cost',
  },
};

const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

// ── CRUD ───────────────────────────────────────────────────

// GET /api/subscriptions?category=&isUnused=&includeArchived=&sort=
export const listSubscriptions = asyncHandler(async (req, res) => {
  const { category, isUnused, includeArchived, sort = 'nextRenewalDate' } = req.query;

  const filter = { user: req.user._id };
  if (includeArchived !== 'true') filter.isArchived = false;
  if (category) filter.category = category;
  if (isUnused !== undefined) filter.isUnused = isUnused === 'true';

  const allowedSorts = {
    nextRenewalDate: { nextRenewalDate: 1 },
    '-nextRenewalDate': { nextRenewalDate: -1 },
    cost: { cost: 1 },
    '-cost': { cost: -1 },
    name: { name: 1 },
    '-createdAt': { createdAt: -1 },
  };
  const sortSpec = allowedSorts[sort] || allowedSorts.nextRenewalDate;

  const subscriptions = await Subscription.find(filter).sort(sortSpec).lean({ virtuals: true });

  res.json({ success: true, count: subscriptions.length, data: subscriptions });
});

// GET /api/subscriptions/:id
export const getSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
  if (!subscription) throw ApiError.notFound('Subscription not found');
  res.json({ success: true, data: subscription });
});

// POST /api/subscriptions
export const createSubscription = asyncHandler(async (req, res) => {
  const payload = { ...req.body, user: req.user._id };
  // Default the currency to the user's preference when omitted.
  if (!payload.currency) payload.currency = req.user.currency;

  const subscription = await Subscription.create(payload);
  res.status(201).json({ success: true, data: subscription });
});

// PATCH /api/subscriptions/:id
export const updateSubscription = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  delete updates.user; // never allow ownership reassignment

  // Keep archivedAt in sync with the archive flag.
  if (updates.isArchived === true) updates.archivedAt = new Date();
  if (updates.isArchived === false) updates.archivedAt = null;

  const subscription = await Subscription.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    { new: true, runValidators: true }
  );
  if (!subscription) throw ApiError.notFound('Subscription not found');

  res.json({ success: true, data: subscription });
});

// PATCH /api/subscriptions/:id/archive  (soft delete)
export const archiveSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isArchived: true, archivedAt: new Date() },
    { new: true }
  );
  if (!subscription) throw ApiError.notFound('Subscription not found');
  res.json({ success: true, data: subscription });
});

// DELETE /api/subscriptions/:id  (hard delete)
export const deleteSubscription = asyncHandler(async (req, res) => {
  const result = await Subscription.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!result) throw ApiError.notFound('Subscription not found');
  res.json({ success: true, message: 'Subscription permanently deleted' });
});

// ── Analytics ──────────────────────────────────────────────

/**
 * GET /api/subscriptions/analytics/dashboard
 *
 * Returns every metric the dashboard needs in a single round trip using a
 * $facet aggregation: summary totals, category breakdown, upcoming renewals
 * (next 7 days) and the unused-subscription savings list. A lightweight
 * projection over the next 6 months is then computed in JS from the same
 * dataset (date-stepping is clearer in JS than in the pipeline).
 */
export const getDashboard = asyncHandler(async (req, res) => {
  const today = startOfDay();
  const in7Days = new Date(today);
  in7Days.setDate(in7Days.getDate() + 7);

  const [result] = await Subscription.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user._id), isArchived: false } },
    { $addFields: { monthlyCost: monthlyCostExpr } },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalMonthly: { $sum: '$monthlyCost' },
              activeCount: { $sum: 1 },
              unusedCount: { $sum: { $cond: ['$isUnused', 1, 0] } },
              unusedMonthly: { $sum: { $cond: ['$isUnused', '$monthlyCost', 0] } },
            },
          },
        ],
        byCategory: [
          {
            $group: {
              _id: '$category',
              monthlyCost: { $sum: '$monthlyCost' },
              count: { $sum: 1 },
            },
          },
          { $sort: { monthlyCost: -1 } },
          {
            $project: {
              _id: 0,
              category: '$_id',
              monthlyCost: { $round: ['$monthlyCost', 2] },
              count: 1,
            },
          },
        ],
        upcoming: [
          { $match: { nextRenewalDate: { $gte: today, $lte: in7Days } } },
          { $sort: { nextRenewalDate: 1 } },
          {
            $project: {
              name: 1,
              cost: 1,
              currency: 1,
              billingCycle: 1,
              category: 1,
              paymentMethod: 1,
              nextRenewalDate: 1,
              isUnused: 1,
              monthlyCost: { $round: ['$monthlyCost', 2] },
            },
          },
        ],
        unused: [
          { $match: { isUnused: true } },
          { $sort: { monthlyCost: -1 } },
          {
            $project: {
              name: 1,
              cost: 1,
              currency: 1,
              billingCycle: 1,
              category: 1,
              nextRenewalDate: 1,
              monthlyCost: { $round: ['$monthlyCost', 2] },
            },
          },
        ],
        // Minimal projection inputs — avoids a second query.
        projectionInputs: [{ $project: { _id: 0, cost: 1, billingCycle: 1, nextRenewalDate: 1 } }],
      },
    },
  ]);

  const summary = result.summary[0] || {
    totalMonthly: 0,
    activeCount: 0,
    unusedCount: 0,
    unusedMonthly: 0,
  };

  const monthlyProjection = buildMonthlyProjection(result.projectionInputs, 6);

  res.json({
    success: true,
    data: {
      summary: {
        totalMonthly: round2(summary.totalMonthly),
        totalYearly: round2(summary.totalMonthly * 12),
        activeCount: summary.activeCount,
        unusedCount: summary.unusedCount,
        // Potential savings if every unused subscription were cancelled.
        potentialMonthlySavings: round2(summary.unusedMonthly),
        potentialYearlySavings: round2(summary.unusedMonthly * 12),
      },
      categoryBreakdown: result.byCategory,
      upcomingRenewals: result.upcoming,
      unusedSubscriptions: result.unused,
      monthlyProjection,
    },
  });
});

const round2 = (n) => Number((n || 0).toFixed(2));

/**
 * Projects actual cash outflow per calendar month for the next `months`
 * months by stepping each subscription's billing occurrences forward and
 * bucketing them by month. This reflects real spikes (e.g. a yearly plan
 * landing in one month) rather than a flat monthly average.
 *
 * @param {Array<{cost:number,billingCycle:string,nextRenewalDate:Date}>} subs
 * @param {number} months
 */
function buildMonthlyProjection(subs, months) {
  const now = new Date();
  const windowStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const windowEnd = new Date(now.getFullYear(), now.getMonth() + months, 1);

  const buckets = [];
  for (let i = 0; i < months; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      amount: 0,
    });
  }
  const bucketByKey = new Map(buckets.map((b) => [b.key, b]));

  for (const sub of subs) {
    let occurrence = new Date(sub.nextRenewalDate);

    // Rewind to the first occurrence at or after the window start so past
    // renewal dates still contribute future billings.
    while (occurrence >= windowStart && billingStepBack(occurrence, sub.billingCycle) >= windowStart) {
      occurrence = billingStepBack(occurrence, sub.billingCycle);
    }
    while (occurrence < windowStart) {
      occurrence = addBillingCycle(occurrence, sub.billingCycle);
    }

    // Walk forward through the window, adding each billing to its month.
    while (occurrence < windowEnd) {
      const key = `${occurrence.getFullYear()}-${occurrence.getMonth()}`;
      const bucket = bucketByKey.get(key);
      if (bucket) bucket.amount += sub.cost;
      occurrence = addBillingCycle(occurrence, sub.billingCycle);
    }
  }

  return buckets.map((b) => ({ label: b.label, amount: round2(b.amount) }));
}

/** Inverse of addBillingCycle, used to rewind to the first in-window billing. */
function billingStepBack(date, billingCycle) {
  const prev = new Date(date);
  switch (billingCycle) {
    case 'weekly':
      prev.setDate(prev.getDate() - 7);
      break;
    case 'monthly':
      prev.setMonth(prev.getMonth() - 1);
      break;
    case 'quarterly':
      prev.setMonth(prev.getMonth() - 3);
      break;
    case 'yearly':
      prev.setFullYear(prev.getFullYear() - 1);
      break;
    default:
      break;
  }
  return prev;
}
