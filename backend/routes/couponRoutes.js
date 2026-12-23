import express from 'express';
import { listAvailableCoupons, validateCoupon } from '../controllers/couponController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/available', listAvailableCoupons);
router.post('/validate', validateCoupon);

export default router;
