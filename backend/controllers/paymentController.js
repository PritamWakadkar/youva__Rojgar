import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Payout from '../models/Payout.js';
import Booking from '../models/Booking.js';
import Employer from '../models/Employer.js';
import Worker from '../models/Worker.js';
import Subscription from '../models/Subscription.js';
import User from '../models/User.js';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { createNotification, notifyAdmins } from '../services/notificationService.js';
import { evaluateCoupon, markCouponRedeemed } from './couponController.js';

export const generateReceiptNo = () =>
  `YR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

export const isDevTestPaymentsEnabled = () =>
  !isRazorpayConfigured && env.nodeEnv !== 'production';

export const signDevOrder = (orderId, paymentId) =>
  crypto
    .createHmac('sha256', env.jwtSecret || 'youva-rojgar-dev-secret')
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

export const createGatewayOrder = async ({ amountInr, receiptNumber, notes }) => {
  const amountPaise = Math.round(amountInr * 100);
  if (isRazorpayConfigured) {
    const razorpay = getRazorpayInstance();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: receiptNumber,
      notes,
    });
    return {
      order,
      keyId: env.razorpay.keyId,
      mode: env.razorpay.keyId.startsWith('rzp_test_') ? 'test' : 'live',
      isSimulated: false,
    };
  }

  if (!isDevTestPaymentsEnabled()) {
    throw new AppError(
      'Payment gateway credentials are not configured in production.',
      503
    );
  }

  const orderId = `order_sim_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
  return {
    order: {
      id: orderId,
      amount: amountPaise,
      currency: 'INR',
      receipt: receiptNumber,
      status: 'created',
    },
    keyId: 'yr_dev_test_mode',
    mode: 'simulated',
    isSimulated: true,
  };
};

export const verifyGatewaySignature = ({ orderId, paymentId, signature, isSimulated }) => {
  const secret = isSimulated
    ? env.jwtSecret || 'youva-rojgar-dev-secret'
    : env.razorpay.keySecret;

  if (!isSimulated && !isRazorpayConfigured) {
    throw new AppError('Razorpay secret not configured.', 503);
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const sigStr = String(signature || '');
  if (expected.length !== sigStr.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(sigStr, 'utf8'));
};

export const finalizeBookingPayment = async ({
  payment,
  paymentId,
  signature,
  paymentMethod = 'RAZORPAY',
  isDirectCash = false,
}) => {
  if (paymentId) payment.razorpayPaymentId = paymentId;
  if (signature) payment.razorpaySignature = signature;
  payment.paymentMethod = String(paymentMethod || 'RAZORPAY').toUpperCase();
  payment.paymentStatus = 'SUCCESS';
  payment.paidAt = new Date();
  if (isDirectCash) {
    payment.cashConfirmedByWorker = true;
    payment.cashConfirmedAt = new Date();
  }
  await payment.save();

  if (payment.couponCode) {
    await markCouponRedeemed(payment.couponCode, payment.payerUserId || payment.employerUserId);
  }

  const booking = await Booking.findById(payment.bookingId);
  if (!booking) return null;

  // Credit gross booking portion (originalAmount includes coupon discount subsidized by platform)
  const creditedAmount = Math.max(payment.amount, payment.originalAmount || payment.amount);
  const newAmountPaid = Math.min(
    booking.totalAmount,
    Math.round((booking.amountPaid || 0) + creditedAmount)
  );
  const newRemaining = Math.max(0, Math.round(booking.totalAmount - newAmountPaid));

  booking.amountPaid = newAmountPaid;
  booking.remainingAmount = newRemaining;
  booking.paymentStatus = newRemaining <= 0 ? 'PAID' : 'PARTIAL';
  if (payment.purpose === 'BOOKING_ADVANCE' && !booking.advancePaidAt) {
    booking.advancePaidAt = new Date();
    booking.paymentPlan = 'ADVANCE';
    if (payment.advancePercent) booking.advancePercent = payment.advancePercent;
    if (!booking.advanceAmount) booking.advanceAmount = creditedAmount;
    if (booking.status === 'ACCEPTED') {
      booking.status = 'CONFIRMED';
      booking.completionStatus = 'IN_PROGRESS';
    }
  }
  booking.payoutStatus = isDirectCash && newRemaining <= 0 ? 'PAID' : 'PENDING';
  await booking.save();

  await Employer.findByIdAndUpdate(booking.employerId, {
    $inc: { totalSpent: payment.amount },
  });

  if (isDirectCash) {
    // Cash paid directly to worker — record payout as settled immediately
    await Payout.create({
      workerId: booking.workerId,
      workerUserId: booking.workerUserId,
      bookingId: booking._id,
      paymentId: payment._id,
      amount: payment.workerAmount,
      payoutStatus: 'PAID',
      providerReference: `CASH-${payment.receiptNumber}`,
      paidAt: new Date(),
    });
    await Worker.findByIdAndUpdate(booking.workerId, {
      $inc: { totalEarnings: payment.workerAmount },
    });
  } else {
    const existingPayout = await Payout.findOne({
      bookingId: booking._id,
      payoutStatus: 'PENDING',
    });
    if (existingPayout) {
      existingPayout.amount = Math.round(existingPayout.amount + payment.workerAmount);
      existingPayout.paymentId = payment._id;
      await existingPayout.save();
    } else {
      await Payout.create({
        workerId: booking.workerId,
        workerUserId: booking.workerUserId,
        bookingId: booking._id,
        paymentId: payment._id,
        amount: payment.workerAmount,
        payoutStatus: 'PENDING',
      });
    }
  }

  const label = isDirectCash
    ? 'Cash Payment Confirmed'
    : payment.purpose === 'BOOKING_ADVANCE'
    ? `Advance payment (${payment.advancePercent}%)`
    : payment.purpose === 'BOOKING_BALANCE'
    ? 'Remaining balance payment'
    : 'Full payment';

  await createNotification({
    userId: booking.workerUserId,
    title: isDirectCash ? 'Cash Receipt Confirmed' : `${label} Received`,
    message: isDirectCash
      ? `You confirmed receiving ₹${payment.amount} in cash for "${booking.workTitle}".`
      : `Employer paid ₹${payment.amount} (${label.toLowerCase()}) for "${booking.workTitle}". Payout allocation: ₹${payment.workerAmount}.`,
    type: 'PAYMENT',
    link: '/worker/earnings',
  });
  await createNotification({
    userId: booking.employerUserId,
    title: isDirectCash ? 'Worker Confirmed Cash Payment' : 'Payment Successful',
    message: `Receipt ${payment.receiptNumber}: ₹${payment.amount} (${payment.paymentMethod})${payment.couponCode ? ` • Coupon ${payment.couponCode} saved ₹${payment.discountAmount}` : ''}.${newRemaining > 0 ? ` Remaining: ₹${newRemaining}.` : ''}`,
    type: 'PAYMENT',
    link: '/employer/payments',
  });
  await notifyAdmins({
    title: `${label} Collected`,
    message: `₹${payment.amount} via ${payment.paymentMethod}${payment.isSimulated ? ' (Test Mode)' : ''}${payment.couponCode ? ` [Coupon: ${payment.couponCode} -₹${payment.discountAmount}]` : ''}.`,
    type: 'PAYMENT',
    link: '/payments',
  });

  return booking;
};

const computeBookingCharge = ({ booking, paymentType, advancePercent }) => {
  const alreadyPaid = Math.max(0, Number(booking.amountPaid) || 0);
  const outstanding = Math.max(0, Math.round(booking.totalAmount - alreadyPaid));

  if (booking.paymentStatus === 'PAID' || outstanding <= 0) {
    throw new AppError('This booking has already been paid in full.', 409);
  }

  let originalAmount = outstanding;
  let purpose = alreadyPaid > 0 ? 'BOOKING_BALANCE' : 'BOOKING_FULL';
  let resolvedAdvancePercent = 0;

  if (paymentType === 'ADVANCE' && alreadyPaid === 0) {
    const allowedPercents = [25, 30, 50, 75];
    const requested = Number(advancePercent) || booking.advancePercent || 30;
    resolvedAdvancePercent = allowedPercents.includes(requested)
      ? requested
      : Math.min(90, Math.max(10, Math.round(requested)));
    originalAmount = Math.max(1, Math.round((booking.totalAmount * resolvedAdvancePercent) / 100));
    if (originalAmount >= booking.totalAmount) {
      purpose = 'BOOKING_FULL';
      resolvedAdvancePercent = 100;
      originalAmount = booking.totalAmount;
    } else {
      purpose = 'BOOKING_ADVANCE';
    }
  } else if (paymentType === 'BALANCE' || alreadyPaid > 0) {
    purpose = 'BOOKING_BALANCE';
    originalAmount = outstanding;
  }

  return { alreadyPaid, outstanding, originalAmount, purpose, resolvedAdvancePercent };
};

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId, paymentType = 'FULL', advancePercent, couponCode = '' } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.employerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the booking employer can initiate payment.', 403);
  }
  if (!['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status)) {
    throw new AppError('Worker must accept the booking before payment.', 400);
  }

  const { alreadyPaid, outstanding, originalAmount, purpose, resolvedAdvancePercent } =
    computeBookingCharge({ booking, paymentType, advancePercent });

  let discountAmount = 0;
  let appliedCouponCode = '';
  let chargeAmount = originalAmount;

  if (couponCode && String(couponCode).trim()) {
    const evalResult = await evaluateCoupon({
      code: couponCode,
      amount: originalAmount,
      appliesTo: 'BOOKING',
      userId: req.user._id,
    });
    discountAmount = evalResult.discountAmount;
    appliedCouponCode = evalResult.code;
    chargeAmount = evalResult.finalAmount;
  }

  const commission = Math.round((originalAmount * booking.commissionPercent) / 100);
  const workerAmount = Math.max(0, originalAmount - commission);

  // Reuse pending order only if exact same booking, purpose, amount, and coupon
  const existing = await Payment.findOne({
    bookingId: booking._id,
    paymentStatus: 'CREATED',
    purpose,
    amount: chargeAmount,
    couponCode: appliedCouponCode,
    paymentMethod: { $ne: 'CASH' },
  });

  if (existing && existing.razorpayOrderId) {
    const isSimulated = Boolean(existing.isSimulated);
    if ((isSimulated && isDevTestPaymentsEnabled()) || (!isSimulated && isRazorpayConfigured)) {
      return res.status(200).json({
        success: true,
        reused: true,
        payment: existing,
        order: {
          id: existing.razorpayOrderId,
          amount: existing.amount * 100,
          currency: existing.currency,
        },
        keyId: isSimulated ? 'yr_dev_test_mode' : env.razorpay.keyId,
        mode: isSimulated ? 'simulated' : env.razorpay.keyId.startsWith('rzp_test_') ? 'test' : 'live',
        isSimulated,
        summary: {
          purpose,
          originalAmount,
          discountAmount,
          couponCode: appliedCouponCode,
          chargeAmount,
          totalAmount: booking.totalAmount,
          alreadyPaid,
          remainingAfter: Math.max(0, outstanding - originalAmount),
          advancePercent: resolvedAdvancePercent,
          commissionPercent: booking.commissionPercent,
          commission,
          workerAmount,
        },
      });
    }
  }

  const receiptNumber = generateReceiptNo();
  const gateway = await createGatewayOrder({
    amountInr: chargeAmount,
    receiptNumber,
    notes: {
      bookingId: booking._id.toString(),
      purpose,
      couponCode: appliedCouponCode,
      employerUserId: req.user._id.toString(),
      workerId: booking.workerId.toString(),
    },
  });

  const payment = await Payment.create({
    purpose,
    bookingId: booking._id,
    payerUserId: req.user._id,
    employerId: booking.employerId,
    employerUserId: req.user._id,
    workerId: booking.workerId,
    workerUserId: booking.workerUserId,
    advancePercent: resolvedAdvancePercent,
    receiptNumber,
    idempotencyKey: `${booking._id}:${gateway.order.id}`,
    amount: chargeAmount,
    originalAmount,
    discountAmount,
    couponCode: appliedCouponCode,
    commissionPercent: booking.commissionPercent,
    commission,
    workerAmount,
    razorpayOrderId: gateway.order.id,
    paymentStatus: 'CREATED',
    isSimulated: gateway.isSimulated,
  });

  if (booking.paymentStatus === 'UNPAID') {
    booking.paymentStatus = 'PENDING';
    booking.remainingAmount = outstanding;
    await booking.save();
  }

  res.status(201).json({
    success: true,
    payment,
    order: gateway.order,
    keyId: gateway.keyId,
    mode: gateway.mode,
    isSimulated: gateway.isSimulated,
    summary: {
      purpose,
      originalAmount,
      discountAmount,
      couponCode: appliedCouponCode,
      chargeAmount,
      totalAmount: booking.totalAmount,
      alreadyPaid,
      remainingAfter: Math.max(0, outstanding - originalAmount),
      advancePercent: resolvedAdvancePercent,
      commissionPercent: booking.commissionPercent,
      commission,
      workerAmount,
    },
  });
});

/**
 * Cash on Pay (Employer marks cash paid directly to worker; awaits worker confirmation).
 */
export const createCashPayment = asyncHandler(async (req, res) => {
  const { bookingId, paymentType = 'FULL', advancePercent, couponCode = '' } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.employerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the booking employer can record a cash payment.', 403);
  }
  if (!['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status)) {
    throw new AppError('Worker must accept the booking before recording cash payment.', 400);
  }

  const existingPendingCash = await Payment.findOne({
    bookingId: booking._id,
    paymentMethod: 'CASH',
    paymentStatus: 'PENDING',
  });
  if (existingPendingCash) {
    throw new AppError('A cash payment is already awaiting worker confirmation for this booking.', 409);
  }

  const { originalAmount, outstanding, purpose, resolvedAdvancePercent } =
    computeBookingCharge({ booking, paymentType, advancePercent });

  let discountAmount = 0;
  let appliedCouponCode = '';
  let chargeAmount = originalAmount;

  if (couponCode && String(couponCode).trim()) {
    const evalResult = await evaluateCoupon({
      code: couponCode,
      amount: originalAmount,
      appliesTo: 'BOOKING',
      userId: req.user._id,
    });
    discountAmount = evalResult.discountAmount;
    appliedCouponCode = evalResult.code;
    chargeAmount = evalResult.finalAmount;
  }

  const receiptNumber = generateReceiptNo();
  const payment = await Payment.create({
    purpose,
    bookingId: booking._id,
    payerUserId: req.user._id,
    employerId: booking.employerId,
    employerUserId: req.user._id,
    workerId: booking.workerId,
    workerUserId: booking.workerUserId,
    advancePercent: resolvedAdvancePercent,
    receiptNumber,
    idempotencyKey: `cash:${booking._id}:${Date.now()}`,
    amount: chargeAmount,
    originalAmount,
    discountAmount,
    couponCode: appliedCouponCode,
    commissionPercent: 0, // direct cash settled offline
    commission: 0,
    workerAmount: chargeAmount,
    paymentStatus: 'PENDING',
    paymentMethod: 'CASH',
    isSimulated: false,
  });

  if (booking.paymentStatus === 'UNPAID') {
    booking.paymentStatus = 'PENDING';
    booking.remainingAmount = outstanding;
    await booking.save();
  }

  await createNotification({
    userId: booking.workerUserId,
    title: 'Cash Payment Waiting Confirmation',
    message: `Employer marked ₹${chargeAmount} paid in cash for "${booking.workTitle}". Please confirm once received.`,
    type: 'PAYMENT',
    link: '/worker/bookings',
  });

  res.status(201).json({
    success: true,
    message: `Cash payment of ₹${chargeAmount} recorded! Waiting for worker to confirm receipt.`,
    payment,
  });
});

/**
 * Worker confirms or rejects a Cash on Pay payment.
 */
export const confirmCashPayment = asyncHandler(async (req, res) => {
  const { action } = req.body; // 'RECEIVED' | 'NOT_RECEIVED'
  const payment = await Payment.findById(req.params.id);
  if (!payment || payment.paymentMethod !== 'CASH') {
    throw new AppError('Cash payment record not found.', 404);
  }
  if (String(payment.workerUserId) !== req.user._id.toString()) {
    throw new AppError('Only the assigned worker can confirm this cash payment.', 403);
  }
  if (payment.paymentStatus !== 'PENDING') {
    throw new AppError(`Cash payment is already ${payment.paymentStatus}.`, 400);
  }

  if (action === 'NOT_RECEIVED') {
    payment.paymentStatus = 'FAILED';
    payment.failureReason = 'Worker reported cash not received';
    await payment.save();

    const booking = await Booking.findById(payment.bookingId);
    if (booking && booking.paymentStatus === 'PENDING' && (booking.amountPaid || 0) === 0) {
      booking.paymentStatus = 'UNPAID';
      await booking.save();
    }

    await createNotification({
      userId: payment.employerUserId,
      title: 'Cash Payment Disputed',
      message: `${req.user.name} marked the ₹${payment.amount} cash payment as NOT received.`,
      type: 'PAYMENT',
      link: '/employer/bookings',
    });

    return res.status(200).json({
      success: true,
      message: 'Marked cash payment as not received.',
      payment,
    });
  }

  const booking = await finalizeBookingPayment({
    payment,
    paymentId: `cash_${payment.receiptNumber}`,
    paymentMethod: 'CASH',
    isDirectCash: true,
  });

  res.status(200).json({
    success: true,
    message: `Confirmed receiving ₹${payment.amount} in cash!`,
    payment,
    booking,
  });
});

export const completeSimulatedPayment = asyncHandler(async (req, res) => {
  if (!isDevTestPaymentsEnabled()) {
    throw new AppError('Test checkout is disabled when live Razorpay keys are active or in production.', 403);
  }
  const { orderId, paymentMethod = 'UPI' } = req.body;
  if (!orderId) throw new AppError('Order ID is required.', 400);

  const payment = await Payment.findOne({ razorpayOrderId: orderId, isSimulated: true });
  if (!payment) throw new AppError('Test payment order not found.', 404);

  const isOwner =
    String(payment.payerUserId || payment.employerUserId) === req.user._id.toString();
  if (!isOwner) throw new AppError('Unauthorized to complete this payment.', 403);

  const paymentId = `pay_sim_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const signature = signDevOrder(orderId, paymentId);

  res.status(200).json({
    success: true,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
    paymentMethod,
  });
});

export const verifyPaymentSignature = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod = 'RAZORPAY',
  } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('Incomplete payment verification parameters.', 400);
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) throw new AppError('Payment record not found.', 404);

  if (payment.paymentStatus === 'SUCCESS' || payment.paymentStatus === 'CAPTURED') {
    return res.status(200).json({
      success: true,
      alreadyVerified: true,
      message: 'Payment already verified.',
      payment,
    });
  }

  const isMatch = verifyGatewaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    isSimulated: Boolean(payment.isSimulated),
  });

  if (!isMatch) {
    payment.paymentStatus = 'FAILED';
    payment.failureReason = 'Signature verification mismatch';
    await payment.save();
    throw new AppError('Payment signature verification failed.', 400);
  }

  if (payment.purpose === 'SUBSCRIPTION') {
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.paymentMethod = String(paymentMethod || 'RAZORPAY').toUpperCase();
    payment.paymentStatus = 'SUCCESS';
    payment.paidAt = new Date();
    await payment.save();

    if (payment.couponCode) {
      await markCouponRedeemed(payment.couponCode, payment.payerUserId);
    }

    const sub = await Subscription.findById(payment.subscriptionId);
    if (sub) {
      const start = new Date();
      const end = new Date(start);
      end.setDate(end.getDate() + 30);

      await Subscription.updateMany(
        { userId: sub.userId, _id: { $ne: sub._id }, status: 'ACTIVE' },
        { $set: { status: 'EXPIRED' } }
      );

      sub.status = 'ACTIVE';
      sub.startDate = start;
      sub.endDate = end;
      sub.paymentId = payment._id;
      sub.paymentMethod = payment.paymentMethod;
      await sub.save();

      await User.findByIdAndUpdate(sub.userId, {
        subscription: {
          plan: sub.plan,
          status: 'ACTIVE',
          startedAt: start,
          expiresAt: end,
          subscriptionId: sub._id,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Subscription payment verified and activated.',
      payment,
    });
  }

  const booking = await finalizeBookingPayment({
    payment,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    paymentMethod,
  });

  res.status(200).json({
    success: true,
    message:
      payment.purpose === 'BOOKING_ADVANCE'
        ? `Advance payment of ₹${payment.amount} verified! Booking confirmed.`
        : 'Payment verified successfully.',
    payment,
    booking,
  });
});

export const listMyPayments = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'EMPLOYER'
      ? { $or: [{ employerUserId: req.user._id }, { payerUserId: req.user._id }] }
      : req.user.role === 'WORKER'
      ? { $or: [{ workerUserId: req.user._id }, { payerUserId: req.user._id }] }
      : {};

  const payments = await Payment.find(filter)
    .populate('bookingId', 'workTitle agreedDailyWage totalDays startDate endDate status paymentStatus amountPaid remainingAmount')
    .populate('subscriptionId', 'plan planName status startDate endDate')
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

export const getPendingCashForBookings = asyncHandler(async (req, res) => {
  const filter = {
    paymentMethod: 'CASH',
    paymentStatus: 'PENDING',
  };
  if (req.user.role === 'WORKER') filter.workerUserId = req.user._id;
  else if (req.user.role === 'EMPLOYER') filter.employerUserId = req.user._id;

  const cashPayments = await Payment.find(filter).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, cashPayments });
});

export const getPaymentReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('bookingId')
    .populate('subscriptionId')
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
  const uid = req.user._id.toString();
  const authorized =
    req.user.role === 'ADMIN' ||
    String(payment.payerUserId || '') === uid ||
    String(payment.employerUserId || '') === uid ||
    String(payment.workerUserId || '') === uid;
  if (!authorized) throw new AppError('Unauthorized.', 403);

  res.status(200).json({ success: true, receipt: payment });
});

export const getPaymentConfigStatus = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    razorpayConfigured: isRazorpayConfigured,
    testCheckoutEnabled: isDevTestPaymentsEnabled(),
    methods: ['RAZORPAY', 'UPI', 'CARD', 'NETBANKING', 'WALLET', 'CASH'],
    mode: isRazorpayConfigured
      ? env.razorpay.keyId.startsWith('rzp_test_')
        ? 'test'
        : 'live'
      : isDevTestPaymentsEnabled()
      ? 'simulated'
      : 'unconfigured',
  });
});
