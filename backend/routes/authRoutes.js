import express from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  uploadAvatar,
  sendOtp,
  verifyOtp,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';
import { registerRules, loginRules } from '../validators/index.js';

const router = express.Router();

router.post('/register', authLimiter, registerRules, validateRequest, register);
router.post('/login', authLimiter, loginRules, validateRequest, login);
router.post('/logout', logout);
router.post('/send-otp', authLimiter, sendOtp);
router.post('/verify-otp', authLimiter, verifyOtp);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);

router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/avatar', protect, uploadSingleImage, uploadAvatar);
router.put('/change-password', protect, changePassword);

export default router;
