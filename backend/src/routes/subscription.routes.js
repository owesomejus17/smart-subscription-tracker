import { Router } from 'express';
import {
  listSubscriptions,
  getSubscription,
  createSubscription,
  updateSubscription,
  archiveSubscription,
  deleteSubscription,
  getDashboard,
} from '../controllers/subscription.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createSubscriptionRules,
  updateSubscriptionRules,
  idParamRules,
} from '../validators/subscription.validator.js';

const router = Router();

// Every subscription route requires an authenticated user.
router.use(requireAuth);

// Analytics — declared before "/:id" so it isn't shadowed by the param route.
router.get('/analytics/dashboard', getDashboard);

router.route('/').get(listSubscriptions).post(createSubscriptionRules, validate, createSubscription);

router
  .route('/:id')
  .get(idParamRules, validate, getSubscription)
  .patch(updateSubscriptionRules, validate, updateSubscription)
  .delete(idParamRules, validate, deleteSubscription);

router.patch('/:id/archive', idParamRules, validate, archiveSubscription);

export default router;
