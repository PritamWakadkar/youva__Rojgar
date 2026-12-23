import express from 'express';
import {
  createPaymentOrder,
  createCashPayment,
  confirmCashPayment,
  getPendingCashForBookings,
  completeSimulatedPayment,
  verifyPaymentSignature,
  listMyPayments,
  getPaymentReceipt,
  getPaymentConfigStatus,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { paymentLimiter } from '../middleware/rateLimiters.js';

const router = express.Router();

router.use(protect);

router.get('/status', getPaymentConfigStatus);
router.get('/cash/pending', getPendingCashForBookings);
router.get('/', listMyPayments);
router.get('/:id/receipt', getPaymentReceipt);
router.post('/order', paymentLimiter, authorize('EMPLOYER'), createPaymentOrder);
router.post('/cash', paymentLimiter, authorize('EMPLOYER'), createCashPayment);
router.put('/:id/confirm-cash', paymentLimiter, authorize('WORKER'), confirmCashPayment);
router.post('/simulate', paymentLimiter, completeSimulatedPayment);
router.post('/verify', paymentLimiter, authorize('EMPLOYER'), verifyPaymentSignature);

export default router;
