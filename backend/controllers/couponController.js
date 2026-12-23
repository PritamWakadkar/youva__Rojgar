import Coupon from '../models/Coupon.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

/**
 * Pure server-side coupon evaluation helper.
 * Used by both /api/coupons/validate and payment/subscription order creation.
 */
export const evaluateCoupon = async ({ code, amount, appliesTo = 'BOOKING', userId }) => {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) {
    throw new AppError('Please enter a coupon code.', 400);
  }

  const coupon = await Coupon.findOne({ code: cleanCode });
  if (!coupon || !coupon.isActive) {
    throw new AppError('Invalid or inactive coupon code.', 404);
  }

  const now = new Date();
  if (coupon.validFrom && new Date(coupon.validFrom) > now) {
    throw new AppError('This coupon is not active yet.', 400);
  }
  if (coupon.validUntil && new Date(coupon.validUntil) < now) {
    throw new AppError('This coupon has expired.', 400);
  }

  if (coupon.appliesTo !== 'ALL' && coupon.appliesTo !== appliesTo) {
    throw new AppError(
      `This coupon only applies to ${coupon.appliesTo.toLowerCase()} payments.`,
      400
    );
  }

  const numericAmount = Math.max(0, Number(amount) || 0);
  if (coupon.minOrderAmount > 0 && numericAmount < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.minOrderAmount} is required for ${coupon.code}.`,
      400
    );
  }

  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('This coupon has reached its maximum usage limit.', 400);
  }

  if (userId) {
    const entry = (coupon.usedBy || []).find(
      (u) => String(u.userId) === String(userId)
    );
    if (entry && entry.count >= (coupon.perUserLimit || 1)) {
      throw new AppError('You have already used this coupon the maximum number of times.', 400);
    }
  }

  let discountAmount = 0;
  if (coupon.discountType === 'PERCENT') {
    discountAmount = Math.round((numericAmount * coupon.discountValue) / 100);
    if (coupon.maxDiscount > 0) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
  } else {
    discountAmount = Math.round(coupon.discountValue);
  }

  // Keep minimum ₹1 payable for gateway orders
  discountAmount = Math.max(0, Math.min(discountAmount, Math.max(0, numericAmount - 1)));
  const finalAmount = Math.max(1, Math.round(numericAmount - discountAmount));

  return {
    coupon,
    code: coupon.code,
    originalAmount: numericAmount,
    discountAmount,
    finalAmount,
  };
};

export const markCouponRedeemed = async (code, userId) => {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return;
  const coupon = await Coupon.findOne({ code: cleanCode });
  if (!coupon) return;

  coupon.usedCount += 1;
  if (userId) {
    const existing = coupon.usedBy.find((u) => String(u.userId) === String(userId));
    if (existing) {
      existing.count += 1;
      existing.lastUsedAt = new Date();
    } else {
      coupon.usedBy.push({ userId, count: 1, lastUsedAt: new Date() });
    }
  }
  await coupon.save();
};

export const listAvailableCoupons = asyncHandler(async (req, res) => {
  const now = new Date();
  const appliesTo = req.query.appliesTo ? String(req.query.appliesTo).toUpperCase() : null;

  const filter = {
    isActive: true,
    $and: [
      { $or: [{ validFrom: null }, { validFrom: { $lte: now } }] },
      { $or: [{ validUntil: null }, { validUntil: { $gte: now } }] },
    ],
  };
  if (appliesTo && ['BOOKING', 'SUBSCRIPTION'].includes(appliesTo)) {
    filter.appliesTo = { $in: ['ALL', appliesTo] };
  }

  const coupons = await Coupon.find(filter)
    .select('code description discountType discountValue maxDiscount minOrderAmount appliesTo validUntil usageLimit usedCount')
    .sort({ createdAt: -1 })
    .lean();

  const available = coupons.filter(
    (c) => !c.usageLimit || c.usedCount < c.usageLimit
  );

  res.status(200).json({ success: true, coupons: available });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, amount, appliesTo = 'BOOKING' } = req.body;
  const result = await evaluateCoupon({
    code,
    amount,
    appliesTo: String(appliesTo).toUpperCase(),
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    valid: true,
    code: result.code,
    description: result.coupon.description,
    discountType: result.coupon.discountType,
    discountValue: result.coupon.discountValue,
    originalAmount: result.originalAmount,
    discountAmount: result.discountAmount,
    finalAmount: result.finalAmount,
  });
});
