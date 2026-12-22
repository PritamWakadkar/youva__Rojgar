import express from 'express';
import {
  createBooking,
  getMyBookings,
  getBookingById,
  respondToBooking,
  confirmBooking,
  confirmCompletion,
  cancelBooking,
  getBookingMessages,
  sendBookingMessage,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', authorize('EMPLOYER'), createBooking);
router.get('/', getMyBookings);
router.get('/:id', getBookingById);
router.put('/:id/respond', authorize('WORKER'), respondToBooking);
router.put('/:id/confirm', authorize('EMPLOYER'), confirmBooking);
router.put('/:id/complete', confirmCompletion);
router.put('/:id/cancel', cancelBooking);
router.get('/:id/messages', getBookingMessages);
router.post('/:id/messages', sendBookingMessage);

export default router;
