import express from 'express';
import {
  getSubscriptionPlans,
  getMySubscription,
  createSubscriptionOrder,
  verifySubscriptionPayment,
  cancelMySubscription,
} from '../controllers/subscriptionController.js';
import { protect } from '../middleware/auth.js';
import { paymentLimiter } from '../middleware/rateLimiters.js';

const router = express.Router();

router.get('/plans', getSubscriptionPlans);

router.use(protect);
router.get('/me', getMySubscription);
router.post('/order', paymentLimiter, createSubscriptionOrder);
router.post('/verify', paymentLimiter, verifySubscriptionPayment);
router.put('/cancel', cancelMySubscription);

export default router;
