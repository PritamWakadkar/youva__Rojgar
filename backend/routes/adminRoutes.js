import express from 'express';
import {
  getDashboardStats,
  getAnalytics,
  listUsers,
  updateUserStatus,
  listAdminWorkers,
  verifyWorker,
  listAdminEmployers,
  verifyEmployer,
  listAdminJobs,
  moderateJob,
  listAdminApplications,
  listAdminBookings,
  listAdminAttendance,
  listAdminPayments,
  listAdminSubscriptions,
  refundPayment,
  listAdminPayouts,
  updatePayoutStatus,
  listAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listAdminCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listAdminReviews,
  deleteReview,
  sendBroadcastNotification,
  exportReportCsv,
  getSettings,
  updateSettings,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Strictly protect EVERY admin route
router.use(protect, authorize('ADMIN'));

router.get('/dashboard', getDashboardStats);
router.get('/analytics', getAnalytics);

router.get('/users', listUsers);
router.put('/users/:id', updateUserStatus);

router.get('/workers', listAdminWorkers);
router.put('/workers/:id/verify', verifyWorker);

router.get('/employers', listAdminEmployers);
router.put('/employers/:id/verify', verifyEmployer);

router.get('/jobs', listAdminJobs);
router.put('/jobs/:id/moderate', moderateJob);

router.get('/applications', listAdminApplications);
router.get('/bookings', listAdminBookings);
router.get('/attendance', listAdminAttendance);

router.get('/payments', listAdminPayments);
router.get('/subscriptions', listAdminSubscriptions);
router.post('/payments/:id/refund', refundPayment);

router.get('/payouts', listAdminPayouts);
router.put('/payouts/:id', updatePayoutStatus);

router.get('/categories', listAdminCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/coupons', listAdminCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

router.get('/reviews', listAdminReviews);
router.delete('/reviews/:id', deleteReview);

router.post('/notifications/broadcast', sendBroadcastNotification);
router.get('/reports/export', exportReportCsv);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);
router.get('/logs', getAuditLogs);

export default router;
