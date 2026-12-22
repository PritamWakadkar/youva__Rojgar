import express from 'express';
import {
  markCheckIn,
  markCheckOut,
  employerApproveAttendance,
  workerConfirmAttendance,
  listAttendance,
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', listAttendance);
router.post('/check-in', authorize('WORKER'), markCheckIn);
router.put('/:id/check-out', authorize('WORKER'), markCheckOut);
router.put('/:id/approve', authorize('EMPLOYER'), employerApproveAttendance);
router.put('/:id/confirm', authorize('WORKER'), workerConfirmAttendance);

export default router;
