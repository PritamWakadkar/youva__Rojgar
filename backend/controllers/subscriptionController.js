import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import { SUBSCRIPTION_PLANS, getPlanById } from '../config/plans.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { createNotification, notifyAdmins } from '../services/notificationService.js';
import {
  createGatewayOrder,
  generateReceiptNo,
  verifyGatewaySignature,
} from './paymentController.js';
import { evaluateCoupon, markCouponRedeemed } from './couponController.js';

export const getSubscriptionPlans = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    plans: SUBSCRIPTION_PLANS,
  });
});

export const getMySubscription = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('subscription role').lean();
  const current = user?.subscription || { plan: 'FREE', status: 'ACTIVE', expiresAt: null };

  // Auto-expire if past end date
  if (
    current.plan !== 'FREE' &&
    current.status === 'ACTIVE' &&
    current.expiresAt &&
    new Date(current.expiresAt) < new Date()
  ) {
    await User.findByIdAndUpdate(req.user._id, {
      'subscription.status': 'EXPIRED',
      'subscription.plan': 'FREE',
    });
    current.status = 'EXPIRED';
    current.plan = 'FREE';
  }

  const history = await Subscription.find({ userId: req.user._id })
    .populate('paymentId', 'receiptNumber amount paymentStatus paymentMethod paidAt isSimulated')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.status(200).json({
    success: true,
    current,
    planDetails: getPlanById(current.plan) || SUBSCRIPTION_PLANS[0],
    history,
  });
});

export const createSubscriptionOrder = asyncHandler(async (req, res) => {
  const { planId, couponCode = '' } = req.body;
  const plan = getPlanById(planId);
  if (!plan || plan.price <= 0) {
    throw new AppError('Please choose a valid paid plan (GO ₹99 or PREMIUM ₹199).', 400);
  }

  let originalAmount = plan.price;
  let discountAmount = 0;
  let appliedCouponCode = '';
  let chargeAmount = plan.price;

  if (couponCode && String(couponCode).trim()) {
    const evalResult = await evaluateCoupon({
      code: couponCode,
      amount: plan.price,
      appliesTo: 'SUBSCRIPTION',
      userId: req.user._id,
    });
    discountAmount = evalResult.discountAmount;
    appliedCouponCode = evalResult.code;
    chargeAmount = evalResult.finalAmount;
  }

  const receiptNumber = generateReceiptNo();
  const gateway = await createGatewayOrder({
    amountInr: chargeAmount,
    receiptNumber,
    notes: {
      purpose: 'SUBSCRIPTION',
      plan: plan.id,
      couponCode: appliedCouponCode,
      userId: req.user._id.toString(),
    },
  });

  const subscription = await Subscription.create({
    userId: req.user._id,
    role: req.user.role,
    plan: plan.id,
    planName: plan.name,
    price: chargeAmount,
    currency: 'INR',
    billingCycle: 'MONTHLY',
    status: 'PENDING',
    features: plan.features,
  });

  const payment = await Payment.create({
    purpose: 'SUBSCRIPTION',
    subscriptionId: subscription._id,
    subscriptionPlan: plan.id,
    payerUserId: req.user._id,
    employerUserId: req.user.role === 'EMPLOYER' ? req.user._id : null,
    workerUserId: req.user.role === 'WORKER' ? req.user._id : null,
    receiptNumber,
    idempotencyKey: `sub:${subscription._id}:${gateway.order.id}`,
    amount: chargeAmount,
    originalAmount,
    discountAmount,
    couponCode: appliedCouponCode,
    currency: 'INR',
    commissionPercent: 0,
    commission: chargeAmount, // 100% platform revenue
    workerAmount: 0,
    razorpayOrderId: gateway.order.id,
    paymentStatus: 'CREATED',
    isSimulated: gateway.isSimulated,
  });

  subscription.paymentId = payment._id;
  await subscription.save();

  res.status(201).json({
    success: true,
    plan,
    subscription,
    payment,
    order: gateway.order,
    keyId: gateway.keyId,
    mode: gateway.mode,
    isSimulated: gateway.isSimulated,
    summary: {
      purpose: 'SUBSCRIPTION',
      originalAmount,
      discountAmount,
      couponCode: appliedCouponCode,
      chargeAmount,
      totalAmount: originalAmount,
    },
  });
});

export const verifySubscriptionPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod = 'UPI',
  } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('Incomplete payment verification details.', 400);
  }

  const payment = await Payment.findOne({
    razorpayOrderId: razorpay_order_id,
    purpose: 'SUBSCRIPTION',
  });
  if (!payment) throw new AppError('Subscription payment order not found.', 404);

  if (String(payment.payerUserId) !== req.user._id.toString()) {
    throw new AppError('Unauthorized to verify this subscription payment.', 403);
  }

  if (payment.paymentStatus === 'SUCCESS' || payment.paymentStatus === 'CAPTURED') {
    const existingSub = await Subscription.findById(payment.subscriptionId);
    return res.status(200).json({
      success: true,
      alreadyVerified: true,
      message: 'Subscription already active.',
      subscription: existingSub,
      payment,
    });
  }

  const isValid = verifyGatewaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    isSimulated: Boolean(payment.isSimulated),
  });

  if (!isValid) {
    payment.paymentStatus = 'FAILED';
    payment.failureReason = 'Signature verification mismatch';
    await payment.save();
    await Subscription.findByIdAndUpdate(payment.subscriptionId, { status: 'CANCELLED' });
    throw new AppError('Subscription payment verification failed.', 400);
  }

  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  payment.paymentMethod = String(paymentMethod || 'UPI').toUpperCase();
  payment.paymentStatus = 'SUCCESS';
  payment.paidAt = new Date();
  await payment.save();

  if (payment.couponCode) {
    await markCouponRedeemed(payment.couponCode, req.user._id);
  }

  const subscription = await Subscription.findById(payment.subscriptionId);
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 30);

  await Subscription.updateMany(
    { userId: req.user._id, _id: { $ne: subscription._id }, status: 'ACTIVE' },
    { $set: { status: 'EXPIRED' } }
  );

  subscription.status = 'ACTIVE';
  subscription.startDate = start;
  subscription.endDate = end;
  subscription.paymentMethod = payment.paymentMethod;
  await subscription.save();

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    {
      subscription: {
        plan: subscription.plan,
        status: 'ACTIVE',
        startedAt: start,
        expiresAt: end,
        subscriptionId: subscription._id,
      },
    },
    { new: true }
  );

  await createNotification({
    userId: req.user._id,
    title: `${subscription.planName} Plan Activated!`,
    message: `Your ₹${subscription.price}/month ${subscription.planName} subscription is active until ${end.toLocaleDateString('en-IN')}.`,
    type: 'PAYMENT',
    link: req.user.role === 'EMPLOYER' ? '/employer/subscription' : '/worker/subscription',
  });

  await notifyAdmins({
    title: `New ${subscription.planName} Subscription`,
    message: `${req.user.name} subscribed to ${subscription.planName} (₹${subscription.price}) via ${payment.paymentMethod}.`,
    type: 'PAYMENT',
    link: '/subscriptions',
  });

  res.status(200).json({
    success: true,
    message: `${subscription.planName} plan activated for 30 days!`,
    subscription,
    payment,
    user: updatedUser.toSafeJSON(),
  });
});

export const cancelMySubscription = asyncHandler(async (req, res) => {
  const active = await Subscription.findOne({
    userId: req.user._id,
    status: 'ACTIVE',
  }).sort({ createdAt: -1 });

  if (!active) {
    throw new AppError('No active paid subscription found.', 404);
  }

  active.status = 'CANCELLED';
  active.cancelledAt = new Date();
  active.autoRenew = false;
  await active.save();

  await User.findByIdAndUpdate(req.user._id, {
    'subscription.plan': 'FREE',
    'subscription.status': 'CANCELLED',
  });

  res.status(200).json({
    success: true,
    message: 'Subscription cancelled. Your account has been moved to the Free plan.',
    subscription: active,
  });
});
