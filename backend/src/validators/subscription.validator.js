import { body, param } from 'express-validator';
import { BILLING_CYCLES } from '../utils/billing.js';
import { CATEGORIES, PAYMENT_METHODS } from '../models/subscription.model.js';

const objectId = (location = param) =>
  location('id').isMongoId().withMessage('Invalid subscription id');

export const createSubscriptionRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('cost')
    .notEmpty()
    .withMessage('Cost is required')
    .isFloat({ min: 0 })
    .withMessage('Cost must be a non-negative number')
    .toFloat(),
  body('currency').optional().isString().isLength({ min: 3, max: 3 }).withMessage('Use a 3-letter currency code'),
  body('billingCycle')
    .optional()
    .isIn(BILLING_CYCLES)
    .withMessage(`Billing cycle must be one of: ${BILLING_CYCLES.join(', ')}`),
  body('category')
    .optional()
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('nextRenewalDate')
    .notEmpty()
    .withMessage('Next renewal date is required')
    .isISO8601()
    .withMessage('Next renewal date must be a valid date')
    .toDate(),
  body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
  body('notes').optional().isString().isLength({ max: 500 }),
  body('isUnused').optional().isBoolean().toBoolean(),
];

// All fields optional on update, but validated when present.
export const updateSubscriptionRules = [
  objectId(),
  body('name').optional().trim().notEmpty().isLength({ max: 120 }),
  body('cost').optional().isFloat({ min: 0 }).toFloat(),
  body('currency').optional().isString().isLength({ min: 3, max: 3 }),
  body('billingCycle').optional().isIn(BILLING_CYCLES),
  body('category').optional().isIn(CATEGORIES),
  body('nextRenewalDate').optional().isISO8601().toDate(),
  body('paymentMethod').optional().isIn(PAYMENT_METHODS),
  body('notes').optional().isString().isLength({ max: 500 }),
  body('isUnused').optional().isBoolean().toBoolean(),
  body('isArchived').optional().isBoolean().toBoolean(),
];

export const idParamRules = [objectId()];
