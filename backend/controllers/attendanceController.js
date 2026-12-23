import Attendance from '../models/Attendance.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler, formatDateKey } from '../utils/helpers.js';
import { createNotification } from '../services/notificationService.js';

const recomputeBookingWage = async (booking) => {
  // Only count records that are BOTH approved by employer AND confirmed by worker
  const verified = await Attendance.find({
    bookingId: booking._id,
    employerApproval: 'APPROVED',
    workerConfirmation: 'CONFIRMED',
    attendanceStatus: { $in: ['PRESENT', 'HALF_DAY'] },
  });

  const verifiedDays = verified.reduce(
    (sum, a) => sum + (a.attendanceStatus === 'HALF_DAY' ? 0.5 : 1),
    0
  );
  booking.verifiedDaysWorked = verifiedDays;

  if (verifiedDays > 0) {
    const calculatedTotal = Math.round(verifiedDays * booking.agreedDailyWage);
    booking.totalAmount = calculatedTotal;
    booking.commissionAmount = Math.round((calculatedTotal * booking.commissionPercent) / 100);
    booking.workerNetAmount = Math.max(0, calculatedTotal - booking.commissionAmount);
    const paid = Math.max(0, Number(booking.amountPaid) || 0);
    booking.remainingAmount = Math.max(0, calculatedTotal - paid);
    if (paid > 0) {
      booking.paymentStatus = booking.remainingAmount === 0 ? 'PAID' : 'PARTIAL';
    }
  }
  await booking.save();
};

export const markCheckIn = asyncHandler(async (req, res) => {
  const { bookingId, date, notes = '' } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);
  if (booking.workerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the assigned worker can check in.', 403);
  }
  if (!['CONFIRMED', 'IN_PROGRESS', 'ACCEPTED'].includes(booking.status)) {
    throw new AppError('Attendance can only be marked for active bookings.', 400);
  }

  const targetDate = date ? new Date(date) : new Date();
  const dateKey = formatDateKey(targetDate);

  let record = await Attendance.findOne({ bookingId: booking._id, dateKey });
  if (record && record.checkIn) {
    throw new AppError('Already checked in for this date.', 409);
  }

  if (!record) {
    record = new Attendance({
      bookingId: booking._id,
      workerId: booking.workerId,
      employerId: booking.employerId,
      date: targetDate,
      dateKey,
    });
  }

  record.checkIn = new Date();
  record.attendanceStatus = 'PRESENT';
  record.workerConfirmation = 'CONFIRMED';
  record.notes = notes;
  await record.save();

  if (booking.status === 'CONFIRMED' || booking.status === 'ACCEPTED') {
    booking.status = 'IN_PROGRESS';
    booking.completionStatus = 'IN_PROGRESS';
    await booking.save();
  }

  await createNotification({
    userId: booking.employerUserId,
    title: 'Worker Checked In',
    message: `${req.user.name} checked in for "${booking.workTitle}" (${dateKey}).`,
    type: 'ATTENDANCE',
    link: '/employer/attendance',
  });

  res.status(201).json({ success: true, message: 'Checked in successfully.', attendance: record });
});

export const markCheckOut = asyncHandler(async (req, res) => {
  const record = await Attendance.findById(req.params.id);
  if (!record) throw new AppError('Attendance record not found.', 404);

  const booking = await Booking.findById(record.bookingId);
  if (!booking || booking.workerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Unauthorized.', 403);
  }
  if (!record.checkIn) throw new AppError('Check in first before checking out.', 400);

  record.checkOut = new Date();
  const diffHours = Math.max(0.5, (record.checkOut - record.checkIn) / (1000 * 60 * 60));
  record.hoursWorked = Number(Math.min(24, diffHours).toFixed(2));
  record.attendanceStatus = record.hoursWorked < 4 ? 'HALF_DAY' : 'PRESENT';
  record.wageEarned =
    record.attendanceStatus === 'HALF_DAY'
      ? Math.round(booking.agreedDailyWage * 0.5)
      : booking.agreedDailyWage;
  await record.save();

  res.status(200).json({ success: true, message: 'Checked out successfully.', attendance: record });
});

export const employerApproveAttendance = asyncHandler(async (req, res) => {
  const { approval, attendanceStatus, notes } = req.body; // APPROVED | REJECTED
  const record = await Attendance.findById(req.params.id);
  if (!record) throw new AppError('Attendance record not found.', 404);

  const booking = await Booking.findById(record.bookingId);
  if (!booking || booking.employerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the booking employer can approve attendance.', 403);
  }

  record.employerApproval = approval === 'REJECTED' ? 'REJECTED' : 'APPROVED';
  if (attendanceStatus) record.attendanceStatus = attendanceStatus;
  if (notes !== undefined) record.notes = notes;
  record.wageEarned =
    record.attendanceStatus === 'PRESENT'
      ? booking.agreedDailyWage
      : record.attendanceStatus === 'HALF_DAY'
      ? Math.round(booking.agreedDailyWage * 0.5)
      : 0;
  await record.save();

  await recomputeBookingWage(booking);

  await createNotification({
    userId: booking.workerUserId,
    title: `Attendance ${record.employerApproval}`,
    message: `Employer marked your attendance on ${record.dateKey} as ${record.employerApproval}.`,
    type: 'ATTENDANCE',
    link: '/worker/attendance',
  });

  res.status(200).json({
    success: true,
    message: `Attendance ${record.employerApproval.toLowerCase()}.`,
    attendance: record,
    bookingSummary: {
      verifiedDaysWorked: booking.verifiedDaysWorked,
      totalAmount: booking.totalAmount,
      workerNetAmount: booking.workerNetAmount,
    },
  });
});

export const workerConfirmAttendance = asyncHandler(async (req, res) => {
  const { confirmation } = req.body; // CONFIRMED | DISPUTED
  const record = await Attendance.findById(req.params.id);
  if (!record) throw new AppError('Attendance record not found.', 404);

  const booking = await Booking.findById(record.bookingId);
  if (!booking || booking.workerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Unauthorized.', 403);
  }

  record.workerConfirmation = confirmation === 'DISPUTED' ? 'DISPUTED' : 'CONFIRMED';
  await record.save();

  await recomputeBookingWage(booking);

  res.status(200).json({
    success: true,
    message: `Attendance ${record.workerConfirmation.toLowerCase()}.`,
    attendance: record,
  });
});

export const listAttendance = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.bookingId) filter.bookingId = req.query.bookingId;

  if (req.user.role === 'WORKER' && req.workerProfile) {
    filter.workerId = req.workerProfile._id;
  } else if (req.user.role === 'EMPLOYER' && req.employerProfile) {
    filter.employerId = req.employerProfile._id;
  }

  const records = await Attendance.find(filter)
    .populate('bookingId', 'workTitle agreedDailyWage status totalDays')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name' },
    })
    .sort({ date: -1 })
    .lean();

  res.status(200).json({ success: true, attendance: records });
});
