import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employer',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
    },
    dateKey: {
      type: String,
      required: true, // YYYY-MM-DD for uniqueness per booking/day
    },
    checkIn: {
      type: Date,
      default: null,
    },
    checkOut: {
      type: Date,
      default: null,
    },
    hoursWorked: {
      type: Number,
      default: 0,
      min: 0,
      max: 24,
    },
    wageEarned: {
      type: Number,
      default: 0,
      min: 0,
    },
    attendanceStatus: {
      type: String,
      enum: ['PRESENT', 'HALF_DAY', 'ABSENT', 'LEAVE'],
      default: 'PRESENT',
    },
    employerApproval: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    workerConfirmation: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'DISPUTED'],
      default: 'PENDING',
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ bookingId: 1, dateKey: 1 }, { unique: true });

const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;
