import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ['BOOKING_FULL', 'BOOKING_ADVANCE', 'BOOKING_BALANCE', 'SUBSCRIPTION'],
      default: 'BOOKING_FULL',
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      default: null,
      index: true,
    },
    subscriptionPlan: {
      type: String,
      enum: ['FREE', 'GO', 'PREMIUM', null],
      default: null,
    },
    payerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employer',
      default: null,
      index: true,
    },
    employerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      default: null,
      index: true,
    },
    workerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    advancePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    receiptNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    originalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    couponCode: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    cashConfirmedByWorker: {
      type: Boolean,
      default: false,
    },
    cashConfirmedAt: {
      type: Date,
      default: null,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    commissionPercent: {
      type: Number,
      required: true,
      default: 5,
    },
    commission: {
      type: Number,
      required: true,
      min: 0,
    },
    workerAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    razorpayOrderId: {
      type: String,
      index: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
    },
    razorpaySignature: {
      type: String,
      select: false,
    },
    paymentStatus: {
      type: String,
      enum: ['CREATED', 'PENDING', 'CAPTURED', 'SUCCESS', 'FAILED', 'REFUNDED'],
      default: 'CREATED',
      index: true,
    },
    paymentMethod: {
      type: String,
      default: 'RAZORPAY',
    },
    isSimulated: {
      type: Boolean,
      default: false,
    },
    webhookVerified: {
      type: Boolean,
      default: false,
    },
    webhookEventId: {
      type: String,
      default: '',
    },
    refundId: {
      type: String,
      default: '',
    },
    refundAmount: {
      type: Number,
      default: 0,
    },
    refundReason: {
      type: String,
      default: '',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ paymentStatus: 1, createdAt: -1 });

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
