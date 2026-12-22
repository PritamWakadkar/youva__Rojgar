import express from 'express';
import {
  listJobs,
  getJobById,
  getMyJobs,
  createJob,
  updateJob,
  deleteJob,
} from '../controllers/jobController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { jobRules } from '../validators/index.js';

const router = express.Router();

router.get('/me/list', protect, authorize('EMPLOYER'), getMyJobs);
router.get('/', listJobs);
router.get('/:id', getJobById);
router.post('/', protect, authorize('EMPLOYER'), jobRules, validateRequest, createJob);
router.put('/:id', protect, authorize('EMPLOYER', 'ADMIN'), updateJob);
router.delete('/:id', protect, authorize('EMPLOYER', 'ADMIN'), deleteJob);

export default router;
