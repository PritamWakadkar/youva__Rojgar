import express from 'express';
import {
  listWorkers,
  getWorkerById,
  getMyWorkerProfile,
  updateMyWorkerProfile,
  addPortfolioItem,
  getWorkerDashboard,
  getWorkerEarnings,
} from '../controllers/workerController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';

const router = express.Router();

// Worker authenticated routes first (avoid shadowing :id)
router.get('/me/profile', protect, authorize('WORKER'), getMyWorkerProfile);
router.put('/me/profile', protect, authorize('WORKER'), updateMyWorkerProfile);
router.post('/me/portfolio', protect, authorize('WORKER'), uploadSingleImage, addPortfolioItem);
router.get('/me/dashboard', protect, authorize('WORKER'), getWorkerDashboard);
router.get('/me/earnings', protect, authorize('WORKER'), getWorkerEarnings);

// Public directory
router.get('/', listWorkers);
router.get('/:id', optionalAuth, getWorkerById);

export default router;
