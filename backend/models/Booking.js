import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
      index: true,
    },
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    workerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employer',
      required: true,
      index: true,
    },
    employerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workTitle: {
      type: String,
      required: true,
      trim: true,
    },
    workLocation: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    agreedDailyWage: {
      type: Number,
      required: true,
      min: 100,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    totalDays: {
      type: Number,
      required: true,
      min: 1,
    },
    verifiedDaysWorked: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionPercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 50,
    },
    commissionAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    workerNetAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    initiatedBy: {
      type: String,
      enum: ['EMPLOYER', 'APPLICATION'],
      default: 'EMPLOYER',
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    completionStatus: {
      type: String,
      enum: ['NOT_STARTED', 'IN_PROGRESS', 'WORKER_CONFIRMED', 'EMPLOYER_APPROVED', 'DISPUTED'],
      default: 'NOT_STARTED',
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PARTIAL', 'PAID', 'REFUNDED'],
      default: 'UNPAID',
      index: true,
    },
    paymentPlan: {
      type: String,
      enum: ['FULL', 'ADVANCE'],
      default: 'FULL',
    },
    advancePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    advanceAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    remainingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    advancePaidAt: {
      type: Date,
      default: null,
    },
    payoutStatus: {
      type: String,
      enum: ['NOT_ELIGIBLE', 'PENDING', 'PROCESSING', 'PAID', 'FAILED'],
      default: 'NOT_ELIGIBLE',
    },
    workerConfirmedAt: { type: Date, default: null },
    employerApprovedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ employerId: 1, status: 1 });
bookingSchema.index({ workerId: 1, status: 1 });

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
