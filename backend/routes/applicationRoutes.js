import express from 'express';
import {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  getEmployerApplications,
  updateApplicationStatus,
} from '../controllers/applicationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// Worker routes
router.post('/', authorize('WORKER'), applyForJob);
router.get('/worker', authorize('WORKER'), getMyApplications);
router.put('/:id/withdraw', authorize('WORKER'), withdrawApplication);

// Employer routes
router.get('/employer', authorize('EMPLOYER'), getEmployerApplications);
router.put('/:id/status', authorize('EMPLOYER'), updateApplicationStatus);

export default router;
