/** Mirrors the backend enums so forms and filters stay in sync. */

export const CATEGORIES = [
  'Entertainment',
  'Utilities',
  'Health',
  'Cloud',
  'Productivity',
  'Education',
  'Finance',
  'Shopping',
  'Other',
];

export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];

export const PAYMENT_METHODS = [
  'Credit Card',
  'Debit Card',
  'UPI',
  'Net Banking',
  'Wallet',
  'PayPal',
  'Other',
];

// Stable color per category, reused by the pie chart and category chips.
export const CATEGORY_COLORS = {
  Entertainment: '#6366f1',
  Utilities: '#06b6d4',
  Health: '#10b981',
  Cloud: '#8b5cf6',
  Productivity: '#f59e0b',
  Education: '#ec4899',
  Finance: '#14b8a6',
  Shopping: '#f43f5e',
  Other: '#64748b',
};

export const colorForCategory = (category) => CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
