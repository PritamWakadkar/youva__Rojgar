import express from 'express';
import {
  getPublicStats,
  getCategories,
  getHomepageData,
  submitContactMessage,
} from '../controllers/publicController.js';

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/categories', getCategories);
router.get('/homepage', getHomepageData);
router.post('/contact', submitContactMessage);

export default router;
