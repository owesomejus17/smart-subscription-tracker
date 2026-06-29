import mongoose from 'mongoose';
import { BILLING_CYCLES, toMonthlyCost } from '../utils/billing.js';

const { Schema, model } = mongoose;

export const CATEGORIES = Object.freeze([
  'Entertainment',
  'Utilities',
  'Health',
  'Cloud',
  'Productivity',
  'Education',
  'Finance',
  'Shopping',
  'Other',
]);

export const PAYMENT_METHODS = Object.freeze([
  'Credit Card',
  'Debit Card',
  'UPI',
  'Net Banking',
  'Wallet',
  'PayPal',
  'Other',
]);

const subscriptionSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      maxlength: [120, 'Name must be at most 120 characters'],
    },
    cost: {
      type: Number,
      required: [true, 'Cost is required'],
      min: [0, 'Cost cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
      maxlength: 3,
    },
    billingCycle: {
      type: String,
      enum: { values: BILLING_CYCLES, message: '{VALUE} is not a valid billing cycle' },
      default: 'monthly',
      required: true,
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: '{VALUE} is not a valid category' },
      default: 'Other',
      index: true,
    },
    nextRenewalDate: {
      type: Date,
      required: [true, 'Next renewal date is required'],
    },
    paymentMethod: {
      type: String,
      enum: { values: PAYMENT_METHODS, message: '{VALUE} is not a valid payment method' },
      default: 'Other',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be at most 500 characters'],
      default: '',
    },
    // Smart-insights flag: user marks a subscription they no longer use.
    isUnused: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Soft-delete / archive. Archived subs are hidden from analytics & lists.
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    // Bookkeeping so the cron worker never double-sends a reminder.
    lastReminderSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// ── Indexes ────────────────────────────────────────────────
// Most list/dashboard queries filter by user and exclude archived rows,
// ordered by the upcoming renewal date — this compound index serves them.
subscriptionSchema.index({ user: 1, isArchived: 1, nextRenewalDate: 1 });
// The cron worker scans all active subs by renewal date across users.
subscriptionSchema.index({ isArchived: 1, nextRenewalDate: 1 });

// ── Virtuals ───────────────────────────────────────────────
// Monthly-normalised cost is derived, never stored, so it can never drift.
subscriptionSchema.virtual('monthlyCost').get(function getMonthlyCost() {
  return Number(toMonthlyCost(this.cost, this.billingCycle).toFixed(2));
});

export const Subscription = model('Subscription', subscriptionSchema);
