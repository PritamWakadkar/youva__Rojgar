import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Payout from '../models/Payout.js';
import Booking from '../models/Booking.js';
import Employer from '../models/Employer.js';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { createNotification, notifyAdmins } from '../services/notificationService.js';

const generateReceiptNo = () =>
  `YR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.employerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the booking employer can initiate payment.', 403);
  }
  if (!['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status)) {
    throw new AppError('Worker must accept the booking before payment.', 400);
  }
  if (booking.paymentStatus === 'PAID') {
    throw new AppError('This booking has already been paid.', 409);
  }

  // Prevent duplicate pending orders: reuse existing created order if amount matches
  const existing = await Payment.findOne({
    bookingId: booking._id,
    paymentStatus: 'CREATED',
    amount: booking.totalAmount,
  });

  if (!isRazorpayConfigured) {
    throw new AppError(
      'Razorpay test credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env to process real test-mode orders.',
      503
    );
  }

  if (existing && existing.razorpayOrderId) {
    return res.status(200).json({
      success: true,
      reused: true,
      payment: existing,
      order: {
        id: existing.razorpayOrderId,
        amount: existing.amount * 100,
        currency: existing.currency,
      },
      keyId: env.razorpay.keyId,
    });
  }

  const razorpay = getRazorpayInstance();
  const receiptNumber = generateReceiptNo();
  const amountPaise = Math.round(booking.totalAmount * 100);

  const order = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: receiptNumber,
    notes: {
      bookingId: booking._id.toString(),
      employerUserId: req.user._id.toString(),
      workerId: booking.workerId.toString(),
    },
  });

  const payment = await Payment.create({
    bookingId: booking._id,
    employerId: booking.employerId,
    employerUserId: req.user._id,
    workerId: booking.workerId,
    workerUserId: booking.workerUserId,
    receiptNumber,
    idempotencyKey: `${booking._id}:${order.id}`,
    amount: booking.totalAmount,
    commissionPercent: booking.commissionPercent,
    commission: booking.commissionAmount,
    workerAmount: booking.workerNetAmount,
    razorpayOrderId: order.id,
    paymentStatus: 'CREATED',
  });

  booking.paymentStatus = 'PENDING';
  await booking.save();

  res.status(201).json({
    success: true,
    payment,
    order,
    keyId: env.razorpay.keyId,
  });
});

export const verifyPaymentSignature = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('Incomplete Razorpay verification parameters.', 400);
  }
  if (!isRazorpayConfigured) {
    throw new AppError('Razorpay secret not configured.', 503);
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) throw new AppError('Payment record not found.', 404);

  // Idempotent guard
  if (payment.paymentStatus === 'SUCCESS' || payment.paymentStatus === 'CAPTURED') {
    return res.status(200).json({
      success: true,
      alreadyVerified: true,
      message: 'Payment already verified.',
      payment,
    });
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const isMatch = crypto.timingSafeEqual(
    Buffer.from(expectedSignature, 'utf8'),
    Buffer.from(String(razorpay_signature), 'utf8')
  );

  if (!isMatch) {
    payment.paymentStatus = 'FAILED';
    payment.failureReason = 'Signature verification mismatch';
    await payment.save();
    throw new AppError('Payment signature verification failed.', 400);
  }

  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  payment.paymentStatus = 'SUCCESS';
  payment.paidAt = new Date();
  await payment.save();

  const booking = await Booking.findById(payment.bookingId);
  if (booking) {
    booking.paymentStatus = 'PAID';
    booking.payoutStatus = 'PENDING';
    await booking.save();

    await Employer.findByIdAndUpdate(booking.employerId, {
      $inc: { totalSpent: payment.amount },
    });

    // Separate worker payout record — stays PENDING until payout provider confirms
    const existingPayout = await Payout.findOne({ bookingId: booking._id });
    if (!existingPayout) {
      await Payout.create({
        workerId: booking.workerId,
        workerUserId: booking.workerUserId,
        bookingId: booking._id,
        paymentId: payment._id,
        amount: payment.workerAmount,
        payoutStatus: 'PENDING',
      });
    }

    await createNotification({
      userId: booking.workerUserId,
      title: 'Payment Received by Platform',
      message: `Employer paid ₹${payment.amount} for "${booking.workTitle}". Your payout of ₹${payment.workerAmount} is queued.`,
      type: 'PAYMENT',
      link: '/worker/payments',
    });
    await createNotification({
      userId: booking.employerUserId,
      title: 'Payment Successful',
      message: `Receipt ${payment.receiptNumber}: ₹${payment.amount} verified.`,
      type: 'PAYMENT',
      link: '/employer/payments',
    });
    await notifyAdmins({
      title: 'Payment Collected',
      message: `₹${payment.amount} collected (Commission: ₹${payment.commission}). Payout queued.`,
      type: 'PAYMENT',
      link: '/admin/payments',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Payment verified successfully.',
    payment,
  });
});

export const listMyPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'EMPLOYER') filter.employerUserId = req.user._id;
  else if (req.user.role === 'WORKER') filter.workerUserId = req.user._id;

  const payments = await Payment.find(filter)
    .populate('bookingId', 'workTitle agreedDailyWage totalDays startDate endDate status')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name' },
    })
    .populate('employerId', 'companyName')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, payments });
});

export const getPaymentReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('bookingId')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name district' },
    })
    .populate({
      path: 'employerId',
      select: 'companyName gstNumber address district',
      populate: { path: 'userId', select: 'name email mobile' },
    })
    .lean();

  if (!payment) throw new AppError('Receipt not found.', 404);
  const authorized =
    req.user.role === 'ADMIN' ||
    payment.employerUserId.toString() === req.user._id.toString() ||
    payment.workerUserId.toString() === req.user._id.toString();
  if (!authorized) throw new AppError('Unauthorized.', 403);

  res.status(200).json({ success: true, receipt: payment });
});

export const getPaymentConfigStatus = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    razorpayConfigured: isRazorpayConfigured,
    mode: isRazorpayConfigured
      ? env.razorpay.keyId.startsWith('rzp_test_')
        ? 'test'
        : 'live'
      : 'unconfigured',
  });
});
