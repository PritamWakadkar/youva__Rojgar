import express from 'express';
import {
  getMyEmployerProfile,
  updateMyEmployerProfile,
  getEmployerDashboard,
} from '../controllers/employerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('EMPLOYER'));
router.get('/me/profile', getMyEmployerProfile);
router.put('/me/profile', updateMyEmployerProfile);
router.get('/me/dashboard', getEmployerDashboard);

export default router;
