import User from '../models/User.js';
import Worker from '../models/Worker.js';
import Employer from '../models/Employer.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Booking from '../models/Booking.js';
import Attendance from '../models/Attendance.js';
import Payment from '../models/Payment.js';
import Payout from '../models/Payout.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import Notification from '../models/Notification.js';
import AdminLog from '../models/AdminLog.js';
import Subscription from '../models/Subscription.js';
import Coupon from '../models/Coupon.js';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { AppError, asyncHandler, generatePagination, sanitizeRegex, toCsv } from '../utils/helpers.js';
import { logAdminAction } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';
import { getPlatformSettings } from '../services/settingService.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalWorkers,
    totalEmployers,
    verifiedWorkers,
    activeWorkers,
    totalJobs,
    activeJobs,
    completedJobs,
    totalBookings,
    revenueAgg,
    todayRevenueAgg,
    commissionAgg,
    pendingPaymentsAgg,
    pendingPayoutsAgg,
    activeSubscriptions,
    subscriptionRevenueAgg,
    recentLogs,
  ] = await Promise.all([
    User.countDocuments(),
    Worker.countDocuments(),
    Employer.countDocuments(),
    Worker.countDocuments({ verificationStatus: 'VERIFIED' }),
    Worker.countDocuments({ availability: 'AVAILABLE' }),
    Job.countDocuments(),
    Job.countDocuments({ status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    Job.countDocuments({ status: 'COMPLETED' }),
    Booking.countDocuments(),
    Payment.aggregate([
      { $match: { paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      {
        $match: {
          paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] },
          paidAt: { $gte: startOfToday },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] } } },
      { $group: { _id: null, total: { $sum: '$commission' } } },
    ]),
    Booking.aggregate([
      { $match: { paymentStatus: { $in: ['UNPAID', 'PENDING', 'PARTIAL'] }, status: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$amountPaid', 0] }] }],
            },
          },
        },
      },
    ]),
    Payout.aggregate([
      { $match: { payoutStatus: { $in: ['PENDING', 'PROCESSING'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Subscription.countDocuments({ status: 'ACTIVE', plan: { $in: ['GO', 'PREMIUM'] } }),
    Payment.aggregate([
      { $match: { purpose: 'SUBSCRIPTION', paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    AdminLog.find().populate('adminId', 'name').sort({ timestamp: -1 }).limit(10).lean(),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalWorkers,
      totalEmployers,
      verifiedWorkers,
      activeWorkers,
      totalJobs,
      activeJobs,
      completedJobs,
      totalBookings,
      totalRevenue: revenueAgg[0]?.total || 0,
      todayRevenue: todayRevenueAgg[0]?.total || 0,
      totalCommission: commissionAgg[0]?.total || 0,
      pendingPayments: pendingPaymentsAgg[0]?.total || 0,
      pendingPayouts: pendingPayoutsAgg[0]?.total || 0,
      activeSubscriptions,
      subscriptionRevenue: subscriptionRevenueAgg[0]?.total || 0,
    },
    recentLogs,
  });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(7, parseInt(req.query.days, 10) || 30));
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [
    dailyRevenue,
    monthlyRevenue,
    workerTrends,
    employerTrends,
    popularCategories,
    locationStats,
    bookingStats,
  ] = await Promise.all([
    Payment.aggregate([
      { $match: { paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] }, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
          commission: { $sum: '$commission' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate([
      { $match: { paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
          commission: { $sum: '$commission' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    User.aggregate([
      { $match: { role: 'WORKER', createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'EMPLOYER', createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Job.aggregate([
      { $group: { _id: '$categoryName', jobs: { $sum: 1 }, avgWage: { $avg: '$dailyWage' } } },
      { $sort: { jobs: -1 } },
      { $limit: 8 },
    ]),
    Worker.aggregate([
      { $match: { district: { $ne: '' } } },
      { $group: { _id: '$district', workers: { $sum: 1 } } },
      { $sort: { workers: -1 } },
      { $limit: 8 },
    ]),
    Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      dailyRevenue,
      monthlyRevenue,
      workerTrends,
      employerTrends,
      popularCategories,
      locationStats,
      bookingStats,
    },
  });
});

// USERS
export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = generatePagination(req.query);
  const { search, role, status } = req.query;
  const filter = {};
  if (role && role !== 'ALL') filter.role = role;
  if (status === 'BLOCKED') filter.isBlocked = true;
  if (status === 'ACTIVE') filter.isBlocked = false;
  if (status === 'VERIFIED') filter.isVerified = true;
  if (search) {
    const rx = new RegExp(sanitizeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { mobile: rx }, { district: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isBlocked, isVerified, name, district, city, village } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === 'ADMIN' && isBlocked === true) {
    throw new AppError('Cannot block an administrator account.', 400);
  }

  if (isBlocked !== undefined) user.isBlocked = Boolean(isBlocked);
  if (isVerified !== undefined) user.isVerified = Boolean(isVerified);
  if (name !== undefined) user.name = name;
  if (district !== undefined) user.district = district;
  if (city !== undefined) user.city = city;
  if (village !== undefined) user.village = village;
  await user.save();

  await logAdminAction({
    adminId: req.user._id,
    action: isBlocked !== undefined ? (isBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER') : 'UPDATE_USER',
    targetType: 'USER',
    targetId: user._id,
    details: { isBlocked, isVerified },
    req,
  });

  res.status(200).json({ success: true, message: 'User updated.', user: user.toSafeJSON() });
});

// WORKERS
export const listAdminWorkers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = generatePagination(req.query);
  const { verificationStatus, category } = req.query;
  const filter = {};
  if (verificationStatus && verificationStatus !== 'ALL') {
    filter.verificationStatus = verificationStatus;
  }
  if (category && category !== 'ALL') filter.categoryName = category;

  const [workers, total] = await Promise.all([
    Worker.find(filter)
      .populate('userId', 'name email mobile district isBlocked isVerified createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Worker.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    workers,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const verifyWorker = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body; // VERIFIED | REJECTED | PENDING
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found.', 404);

  worker.verificationStatus = status;
  worker.verificationNote = note;
  await worker.save();

  if (status === 'VERIFIED') {
    await User.findByIdAndUpdate(worker.userId, { isVerified: true });
  }

  await logAdminAction({
    adminId: req.user._id,
    action: `WORKER_VERIFICATION_${status}`,
    targetType: 'WORKER',
    targetId: worker._id,
    details: { note },
    req,
  });

  await createNotification({
    userId: worker.userId,
    title: `Profile Verification ${status}`,
    message:
      status === 'VERIFIED'
        ? 'Congratulations! Your worker profile now carries the Verified badge.'
        : `Verification status updated to ${status}. ${note}`,
    type: 'ADMIN',
    link: '/worker/profile',
  });

  res.status(200).json({ success: true, message: `Worker marked as ${status}.`, worker });
});

// EMPLOYERS
export const listAdminEmployers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = generatePagination(req.query);
  const { verificationStatus } = req.query;
  const filter = {};
  if (verificationStatus && verificationStatus !== 'ALL') {
    filter.verificationStatus = verificationStatus;
  }

  const [employers, total] = await Promise.all([
    Employer.find(filter)
      .populate('userId', 'name email mobile district isBlocked isVerified createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Employer.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    employers,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const verifyEmployer = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  const employer = await Employer.findById(req.params.id);
  if (!employer) throw new AppError('Employer not found.', 404);

  employer.verificationStatus = status;
  employer.verificationNote = note;
  await employer.save();

  if (status === 'VERIFIED') {
    await User.findByIdAndUpdate(employer.userId, { isVerified: true });
  }

  await logAdminAction({
    adminId: req.user._id,
    action: `EMPLOYER_VERIFICATION_${status}`,
    targetType: 'EMPLOYER',
    targetId: employer._id,
    details: { note },
    req,
  });

  res.status(200).json({ success: true, message: `Employer marked as ${status}.`, employer });
});

// JOBS
export const listAdminJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = generatePagination(req.query);
  const filter = {};
  if (req.query.status && req.query.status !== 'ALL') filter.status = req.query.status;
  if (req.query.category && req.query.category !== 'ALL') filter.categoryName = req.query.category;

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('employerId', 'companyName employerType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    jobs,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const moderateJob = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found.', 404);

  job.status = status;
  job.moderationNote = note;
  await job.save();

  await logAdminAction({
    adminId: req.user._id,
    action: `JOB_STATUS_${status}`,
    targetType: 'JOB',
    targetId: job._id,
    details: { note },
    req,
  });

  await createNotification({
    userId: job.employerUserId,
    title: 'Job Moderation Update',
    message: `Your job "${job.title}" status is now ${status}. ${note}`,
    type: 'JOB',
    link: '/employer/jobs',
  });

  res.status(200).json({ success: true, message: `Job status updated to ${status}.`, job });
});

// APPLICATIONS, BOOKINGS, ATTENDANCE
export const listAdminApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find()
    .populate('jobId', 'title categoryName dailyWage')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name' },
    })
    .populate('employerId', 'companyName')
    .sort({ appliedAt: -1 })
    .limit(100)
    .lean();
  res.status(200).json({ success: true, applications });
});

export const listAdminBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'ALL') filter.status = req.query.status;

  const bookings = await Booking.find(filter)
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name mobile' },
    })
    .populate({
      path: 'employerId',
      select: 'companyName',
      populate: { path: 'userId', select: 'name mobile' },
    })
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();

  res.status(200).json({ success: true, bookings });
});

export const listAdminAttendance = asyncHandler(async (req, res) => {
  const records = await Attendance.find()
    .populate('bookingId', 'workTitle agreedDailyWage')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name' },
    })
    .populate('employerId', 'companyName')
    .sort({ date: -1 })
    .limit(150)
    .lean();
  res.status(200).json({ success: true, attendance: records });
});

// PAYMENTS & REFUNDS
export const listAdminPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'ALL') filter.paymentStatus = req.query.status;
  if (req.query.purpose && req.query.purpose !== 'ALL') filter.purpose = req.query.purpose;

  const payments = await Payment.find(filter)
    .populate('bookingId', 'workTitle agreedDailyWage totalDays')
    .populate('subscriptionId', 'plan planName status')
    .populate('payerUserId', 'name email role')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name' },
    })
    .populate('employerId', 'companyName')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.status(200).json({ success: true, payments });
});

export const listAdminSubscriptions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'ALL') filter.status = req.query.status;
  if (req.query.plan && req.query.plan !== 'ALL') filter.plan = req.query.plan;

  const subscriptions = await Subscription.find(filter)
    .populate('userId', 'name email mobile role district')
    .populate('paymentId', 'receiptNumber amount paymentStatus paymentMethod paidAt isSimulated')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const summary = {
    total: subscriptions.length,
    activeGo: subscriptions.filter((s) => s.status === 'ACTIVE' && s.plan === 'GO').length,
    activePremium: subscriptions.filter((s) => s.status === 'ACTIVE' && s.plan === 'PREMIUM').length,
    totalRevenue: subscriptions
      .filter((s) => s.paymentId?.paymentStatus === 'SUCCESS' || s.paymentId?.paymentStatus === 'CAPTURED')
      .reduce((sum, s) => sum + (s.price || 0), 0),
  };

  res.status(200).json({ success: true, subscriptions, summary });
});

export const refundPayment = asyncHandler(async (req, res) => {
  const { reason = 'Refund initiated by administrator' } = req.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found.', 404);
  if (!['SUCCESS', 'CAPTURED'].includes(payment.paymentStatus)) {
    throw new AppError('Only successful payments can be refunded.', 400);
  }
  if (!isRazorpayConfigured || !payment.razorpayPaymentId) {
    throw new AppError('Razorpay credentials or payment ID unavailable for automated refund.', 503);
  }

  const razorpay = getRazorpayInstance();
  const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
    amount: Math.round(payment.amount * 100),
    notes: { reason },
  });

  payment.paymentStatus = 'REFUNDED';
  payment.refundId = refund.id;
  payment.refundAmount = payment.amount;
  payment.refundReason = reason;
  await payment.save();

  await Booking.findByIdAndUpdate(payment.bookingId, { paymentStatus: 'REFUNDED' });
  await logAdminAction({
    adminId: req.user._id,
    action: 'REFUND_PAYMENT',
    targetType: 'PAYMENT',
    targetId: payment._id,
    details: { refundId: refund.id, reason },
    req,
  });

  res.status(200).json({ success: true, message: 'Refund processed via Razorpay.', payment });
});

// PAYOUTS — never mark PAID without verified provider reference!
export const listAdminPayouts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'ALL') filter.payoutStatus = req.query.status;

  const payouts = await Payout.find(filter)
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name mobile district' },
    })
    .populate('bookingId', 'workTitle totalAmount workerNetAmount')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.status(200).json({ success: true, payouts });
});

export const updatePayoutStatus = asyncHandler(async (req, res) => {
  const { payoutStatus, providerReference = '', failureReason = '' } = req.body;
  const payout = await Payout.findById(req.params.id);
  if (!payout) throw new AppError('Payout record not found.', 404);

  if (payoutStatus === 'PAID' && !providerReference.trim()) {
    throw new AppError(
      'A confirmed payout provider reference (e.g. UTR / RazorpayX payout ID) is required before marking a payout as PAID.',
      400
    );
  }

  payout.payoutStatus = payoutStatus;
  if (providerReference) payout.providerReference = providerReference.trim();
  if (failureReason) payout.failureReason = failureReason;
  payout.processedBy = req.user._id;
  if (payoutStatus === 'PAID') {
    payout.paidAt = new Date();
    await Worker.findByIdAndUpdate(payout.workerId, { $inc: { totalEarnings: payout.amount } });
  }
  await payout.save();

  await Booking.findByIdAndUpdate(payout.bookingId, { payoutStatus });

  await logAdminAction({
    adminId: req.user._id,
    action: `PAYOUT_${payoutStatus}`,
    targetType: 'PAYOUT',
    targetId: payout._id,
    details: { providerReference, amount: payout.amount },
    req,
  });

  await createNotification({
    userId: payout.workerUserId,
    title: `Payout ${payoutStatus}`,
    message:
      payoutStatus === 'PAID'
        ? `₹${payout.amount} has been transferred. Ref: ${providerReference}`
        : `Your payout of ₹${payout.amount} status updated to ${payoutStatus}.`,
    type: 'PAYOUT',
    link: '/worker/earnings',
  });

  res.status(200).json({ success: true, message: 'Payout record updated.', payout });
});

// CATEGORIES
export const listAdminCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  res.status(200).json({ success: true, categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, nameMr = '', nameHi = '', description = '', icon = 'Briefcase', defaultMinWage = 400, sortOrder = 0 } = req.body;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const category = await Category.create({ name, slug, nameMr, nameHi, description, icon, defaultMinWage, sortOrder });

  await logAdminAction({
    adminId: req.user._id,
    action: 'CREATE_CATEGORY',
    targetType: 'CATEGORY',
    targetId: category._id,
    details: { name },
    req,
  });

  res.status(201).json({ success: true, message: 'Category created.', category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) throw new AppError('Category not found.', 404);
  res.status(200).json({ success: true, message: 'Category updated.', category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);
  res.status(200).json({ success: true, message: 'Category deleted.' });
});

// COUPONS
export const listAdminCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const {
    code,
    description = '',
    discountType = 'PERCENT',
    discountValue,
    maxDiscount = 0,
    minOrderAmount = 0,
    appliesTo = 'ALL',
    usageLimit = 0,
    perUserLimit = 1,
    validUntil = null,
    isActive = true,
  } = req.body;

  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3) {
    throw new AppError('Coupon code must be at least 3 characters.', 400);
  }
  const value = Number(discountValue);
  if (!Number.isFinite(value) || value <= 0) {
    throw new AppError('Discount value must be greater than 0.', 400);
  }
  if (discountType === 'PERCENT' && value > 90) {
    throw new AppError('Percentage discount cannot exceed 90%.', 400);
  }

  const exists = await Coupon.findOne({ code: cleanCode });
  if (exists) throw new AppError(`Coupon code "${cleanCode}" already exists.`, 409);

  const coupon = await Coupon.create({
    code: cleanCode,
    description,
    discountType,
    discountValue: value,
    maxDiscount: Number(maxDiscount) || 0,
    minOrderAmount: Number(minOrderAmount) || 0,
    appliesTo,
    usageLimit: Number(usageLimit) || 0,
    perUserLimit: Math.max(1, Number(perUserLimit) || 1),
    validUntil: validUntil ? new Date(validUntil) : null,
    isActive: Boolean(isActive),
    createdBy: req.user._id,
  });

  await logAdminAction({
    adminId: req.user._id,
    action: 'CREATE_COUPON',
    targetType: 'COUPON',
    targetId: coupon._id,
    details: { code: cleanCode, discountType, discountValue: value },
    req,
  });

  res.status(201).json({ success: true, message: `Coupon ${cleanCode} created!`, coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const allowed = ['description', 'discountType', 'discountValue', 'maxDiscount', 'minOrderAmount', 'appliesTo', 'usageLimit', 'perUserLimit', 'validUntil', 'isActive'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = key === 'validUntil' && req.body[key] ? new Date(req.body[key]) : req.body[key];
    }
  }
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!coupon) throw new AppError('Coupon not found.', 404);
  res.status(200).json({ success: true, message: 'Coupon updated.', coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new AppError('Coupon not found.', 404);
  await logAdminAction({
    adminId: req.user._id,
    action: 'DELETE_COUPON',
    targetType: 'COUPON',
    targetId: coupon._id,
    details: { code: coupon.code },
    req,
  });
  res.status(200).json({ success: true, message: 'Coupon deleted.' });
});

// REVIEWS
export const listAdminReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate({ path: 'workerId', select: 'categoryName', populate: { path: 'userId', select: 'name' } })
    .populate('employerId', 'companyName')
    .populate('bookingId', 'workTitle')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.status(200).json({ success: true, reviews });
});

export const deleteReview = asyncHandler(async (req, res) => {
  await Review.findByIdAndDelete(req.params.id);
  await logAdminAction({
    adminId: req.user._id,
    action: 'DELETE_REVIEW',
    targetType: 'REVIEW',
    targetId: req.params.id,
    req,
  });
  res.status(200).json({ success: true, message: 'Review removed.' });
});

// BROADCAST NOTIFICATIONS
export const sendBroadcastNotification = asyncHandler(async (req, res) => {
  const { targetRole = 'ALL', title, message } = req.body;
  if (!title || !message) throw new AppError('Title and message are required.', 400);
  const query = targetRole === 'ALL' ? { isBlocked: false } : { role: targetRole, isBlocked: false };
  const users = await User.find(query).select('_id').limit(500);
  await Notification.insertMany(
    users.map((u) => ({ userId: u._id, title, message, type: 'ADMIN' }))
  );
  res.status(201).json({
    success: true,
    message: `Notification queued for ${users.length} users.`,
  });
});

// REPORTS (CSV EXPORT)
export const exportReportCsv = asyncHandler(async (req, res) => {
  const { type = 'payments', from, to, status, category } = req.query;
  const dateFilter = {};
  if (from) dateFilter.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    dateFilter.$lte = end;
  }

  let csv = '';
  if (type === 'payments') {
    const filter = {};
    if (Object.keys(dateFilter).length) filter.createdAt = dateFilter;
    if (status && status !== 'ALL') filter.paymentStatus = status;
    const rows = await Payment.find(filter)
      .populate('employerId', 'companyName')
      .populate({ path: 'workerId', populate: { path: 'userId', select: 'name' } })
      .sort({ createdAt: -1 })
      .lean();
    csv = toCsv(rows, [
      { label: 'Receipt', key: 'receiptNumber' },
      { label: 'Employer', value: (r) => r.employerId?.companyName || '' },
      { label: 'Worker', value: (r) => r.workerId?.userId?.name || '' },
      { label: 'Amount (INR)', key: 'amount' },
      { label: 'Commission (INR)', key: 'commission' },
      { label: 'Worker Payout (INR)', key: 'workerAmount' },
      { label: 'Status', key: 'paymentStatus' },
      { label: 'Razorpay Payment ID', key: 'razorpayPaymentId' },
      { label: 'Date', value: (r) => new Date(r.createdAt).toISOString() },
    ]);
  } else if (type === 'jobs') {
    const filter = {};
    if (Object.keys(dateFilter).length) filter.createdAt = dateFilter;
    if (status && status !== 'ALL') filter.status = status;
    if (category && category !== 'ALL') filter.categoryName = category;
    const rows = await Job.find(filter).populate('employerId', 'companyName').sort({ createdAt: -1 }).lean();
    csv = toCsv(rows, [
      { label: 'Title', key: 'title' },
      { label: 'Category', key: 'categoryName' },
      { label: 'Employer', value: (r) => r.employerId?.companyName || '' },
      { label: 'Location', key: 'location' },
      { label: 'District', key: 'district' },
      { label: 'Daily Wage', key: 'dailyWage' },
      { label: 'Required Workers', key: 'requiredWorkers' },
      { label: 'Status', key: 'status' },
      { label: 'Date', value: (r) => new Date(r.createdAt).toISOString() },
    ]);
  } else if (type === 'bookings') {
    const filter = {};
    if (Object.keys(dateFilter).length) filter.createdAt = dateFilter;
    if (status && status !== 'ALL') filter.status = status;
    const rows = await Booking.find(filter)
      .populate('employerId', 'companyName')
      .populate({ path: 'workerId', populate: { path: 'userId', select: 'name' } })
      .sort({ createdAt: -1 })
      .lean();
    csv = toCsv(rows, [
      { label: 'Work Title', key: 'workTitle' },
      { label: 'Employer', value: (r) => r.employerId?.companyName || '' },
      { label: 'Worker', value: (r) => r.workerId?.userId?.name || '' },
      { label: 'Daily Wage', key: 'agreedDailyWage' },
      { label: 'Days', key: 'totalDays' },
      { label: 'Total Amount', key: 'totalAmount' },
      { label: 'Status', key: 'status' },
      { label: 'Payment Status', key: 'paymentStatus' },
    ]);
  } else {
    throw new AppError('Invalid report type.', 400);
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="youva-rojgar-${type}-report.csv"`);
  res.status(200).send(csv);
});

// SETTINGS & AUDIT LOGS
export const getSettings = asyncHandler(async (req, res) => {
  const settings = await getPlatformSettings();
  res.status(200).json({ success: true, settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getPlatformSettings();
  const allowed = [
    'platformName',
    'commissionPercent',
    'requireJobApproval',
    'supportEmail',
    'supportPhone',
    'emailNotificationsEnabled',
    'smsNotificationsEnabled',
    'maintenanceMode',
  ];
  for (const k of allowed) {
    if (req.body[k] !== undefined) settings[k] = req.body[k];
  }
  await settings.save();

  await logAdminAction({
    adminId: req.user._id,
    action: 'UPDATE_SETTINGS',
    targetType: 'SETTING',
    targetId: settings._id,
    details: req.body,
    req,
  });

  res.status(200).json({ success: true, message: 'Settings saved.', settings });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AdminLog.find()
    .populate('adminId', 'name email')
    .sort({ timestamp: -1 })
    .limit(100)
    .lean();
  res.status(200).json({ success: true, logs });
});
