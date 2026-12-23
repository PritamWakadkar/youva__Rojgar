import Booking from '../models/Booking.js';
import Worker from '../models/Worker.js';
import Employer from '../models/Employer.js';
import Message from '../models/Message.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { getPlatformSettings } from '../services/settingService.js';
import { getEffectiveCommissionPercent } from '../config/plans.js';
import { createNotification } from '../services/notificationService.js';
import { getIO } from '../config/socket.js';

export const createBooking = asyncHandler(async (req, res) => {
  const employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) throw new AppError('Only employers can send hiring requests.', 403);

  const {
    workerId,
    jobId = null,
    workTitle,
    workLocation = '',
    notes = '',
    agreedDailyWage,
    startDate,
    totalDays = 1,
    paymentPlan = 'FULL',
    advancePercent = 0,
  } = req.body;

  const worker = await Worker.findById(workerId).populate('userId', 'name isBlocked');
  if (!worker || worker.userId?.isBlocked) {
    throw new AppError('Worker not found or unavailable.', 404);
  }

  const settings = await getPlatformSettings();
  const effectiveCommissionPercent = getEffectiveCommissionPercent(
    settings.commissionPercent,
    req.user.subscription
  );
  const wage = Number(agreedDailyWage) || worker.dailyWage;
  const days = Math.max(1, Number(totalDays) || 1);
  const totalAmount = Math.round(wage * days);
  const commissionAmount = Math.round((totalAmount * effectiveCommissionPercent) / 100);
  const workerNetAmount = Math.max(0, totalAmount - commissionAmount);

  const isAdvance = paymentPlan === 'ADVANCE' && Number(advancePercent) > 0;
  const safeAdvancePct = isAdvance
    ? Math.min(100, Math.max(10, Math.round(Number(advancePercent))))
    : 0;
  const advanceAmount = isAdvance
    ? Math.round((totalAmount * safeAdvancePct) / 100)
    : 0;

  const start = new Date(startDate || Date.now());
  const end = new Date(start);
  end.setDate(end.getDate() + days - 1);

  const booking = await Booking.create({
    jobId,
    workerId: worker._id,
    workerUserId: worker.userId._id,
    employerId: employer._id,
    employerUserId: req.user._id,
    workTitle: workTitle || `${worker.categoryName} Work`,
    workLocation: workLocation || employer.address || employer.district,
    notes,
    agreedDailyWage: wage,
    startDate: start,
    endDate: end,
    totalDays: days,
    totalAmount,
    commissionPercent: effectiveCommissionPercent,
    commissionAmount,
    workerNetAmount,
    paymentPlan: isAdvance ? 'ADVANCE' : 'FULL',
    advancePercent: safeAdvancePct,
    advanceAmount,
    amountPaid: 0,
    remainingAmount: totalAmount,
    initiatedBy: 'EMPLOYER',
    status: 'PENDING',
  });

  await createNotification({
    userId: worker.userId._id,
    title: 'New Hiring Request',
    message: `${employer.companyName || req.user.name} sent a hiring request for ₹${wage}/day (${days} days).`,
    type: 'HIRING',
    link: '/worker/bookings',
    metadata: { bookingId: booking._id },
  });

  res.status(201).json({
    success: true,
    message: 'Hiring request sent to the worker.',
    booking,
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'WORKER') {
    filter.workerUserId = req.user._id;
  } else if (req.user.role === 'EMPLOYER') {
    filter.employerUserId = req.user._id;
  }
  if (req.query.status && req.query.status !== 'ALL') {
    filter.status = req.query.status;
  }

  const bookings = await Booking.find(filter)
    .populate({
      path: 'workerId',
      select: 'categoryName experience dailyWage rating verificationStatus',
      populate: { path: 'userId', select: 'name profileImage mobile district' },
    })
    .populate({
      path: 'employerId',
      select: 'companyName employerType district verificationStatus',
      populate: { path: 'userId', select: 'name profileImage mobile district' },
    })
    .populate('jobId', 'title categoryName')
    .sort({ createdAt: -1 })
    .lean();

  // Protect contact numbers until booking is accepted/confirmed
  const safeBookings = bookings.map((b) => {
    const authorized =
      req.user.role === 'ADMIN' ||
      ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.status);
    if (!authorized) {
      if (b.workerId?.userId?.mobile) b.workerId.userId.mobile = 'Hidden until accepted';
      if (b.employerId?.userId?.mobile) b.employerId.userId.mobile = 'Hidden until accepted';
    }
    return b;
  });

  res.status(200).json({ success: true, bookings: safeBookings });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate({
      path: 'workerId',
      select: 'categoryName experience dailyWage rating verificationStatus skills',
      populate: { path: 'userId', select: 'name profileImage mobile district' },
    })
    .populate({
      path: 'employerId',
      select: 'companyName employerType district verificationStatus',
      populate: { path: 'userId', select: 'name profileImage mobile district' },
    })
    .lean();

  if (!booking) throw new AppError('Booking not found.', 404);

  const isParticipant =
    req.user.role === 'ADMIN' ||
    booking.workerUserId.toString() === req.user._id.toString() ||
    booking.employerUserId.toString() === req.user._id.toString();

  if (!isParticipant) throw new AppError('Unauthorized to view this booking.', 403);

  res.status(200).json({ success: true, booking });
});

export const respondToBooking = asyncHandler(async (req, res) => {
  const { action } = req.body; // 'ACCEPT' | 'REJECT'
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.workerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the assigned worker can accept or reject this request.', 403);
  }
  if (booking.status !== 'PENDING') {
    throw new AppError(`Booking is already ${booking.status}.`, 400);
  }

  booking.status = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
  await booking.save();

  await createNotification({
    userId: booking.employerUserId,
    title: action === 'ACCEPT' ? 'Hiring Request Accepted' : 'Hiring Request Declined',
    message: `${req.user.name} ${action === 'ACCEPT' ? 'accepted' : 'declined'} "${booking.workTitle}".`,
    type: 'BOOKING',
    link: '/employer/bookings',
  });

  res.status(200).json({
    success: true,
    message: action === 'ACCEPT' ? 'Hiring request accepted.' : 'Hiring request declined.',
    booking,
  });
});

export const confirmBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);
  if (booking.employerUserId.toString() !== req.user._id.toString()) {
    throw new AppError('Only the employer can confirm this booking.', 403);
  }
  if (!['ACCEPTED', 'PENDING'].includes(booking.status)) {
    throw new AppError('Booking cannot be confirmed in its current state.', 400);
  }
  if (booking.status === 'PENDING') {
    throw new AppError('Wait for the worker to accept the request before confirming.', 400);
  }

  booking.status = 'CONFIRMED';
  booking.completionStatus = 'IN_PROGRESS';
  await booking.save();

  await createNotification({
    userId: booking.workerUserId,
    title: 'Booking Confirmed',
    message: `Your booking "${booking.workTitle}" is confirmed. Attendance tracking is now open.`,
    type: 'BOOKING',
    link: '/worker/bookings',
  });

  res.status(200).json({ success: true, message: 'Booking confirmed.', booking });
});

export const confirmCompletion = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isWorker = booking.workerUserId.toString() === req.user._id.toString();
  const isEmployer = booking.employerUserId.toString() === req.user._id.toString();
  if (!isWorker && !isEmployer) {
    throw new AppError('Unauthorized.', 403);
  }

  if (isWorker) {
    booking.completionStatus = 'WORKER_CONFIRMED';
    booking.workerConfirmedAt = new Date();
    await booking.save();
    await createNotification({
      userId: booking.employerUserId,
      title: 'Work Marked Complete',
      message: `${req.user.name} marked "${booking.workTitle}" as completed. Please review and approve.`,
      type: 'BOOKING',
      link: '/employer/bookings',
    });
    return res.status(200).json({
      success: true,
      message: 'Completion submitted. Waiting for employer approval.',
      booking,
    });
  }

  // Employer approval completes the booking
  booking.completionStatus = 'EMPLOYER_APPROVED';
  booking.employerApprovedAt = new Date();
  booking.status = 'COMPLETED';
  await booking.save();

  await Worker.findByIdAndUpdate(booking.workerId, { $inc: { completedJobs: 1 } });

  await createNotification({
    userId: booking.workerUserId,
    title: 'Work Approved & Completed',
    message: `Employer approved completion of "${booking.workTitle}".`,
    type: 'BOOKING',
    link: '/worker/bookings',
  });

  res.status(200).json({
    success: true,
    message: 'Booking marked as completed.',
    booking,
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isAllowed =
    req.user.role === 'ADMIN' ||
    booking.employerUserId.toString() === req.user._id.toString() ||
    booking.workerUserId.toString() === req.user._id.toString();
  if (!isAllowed) throw new AppError('Unauthorized.', 403);
  if (booking.status === 'COMPLETED') {
    throw new AppError('Completed bookings cannot be cancelled.', 400);
  }

  booking.status = 'CANCELLED';
  await booking.save();

  const notifyId =
    req.user._id.toString() === booking.employerUserId.toString()
      ? booking.workerUserId
      : booking.employerUserId;

  await createNotification({
    userId: notifyId,
    title: 'Booking Cancelled',
    message: `Booking "${booking.workTitle}" was cancelled.`,
    type: 'BOOKING',
    link: req.user.role === 'EMPLOYER' ? '/worker/bookings' : '/employer/bookings',
  });

  res.status(200).json({ success: true, message: 'Booking cancelled.', booking });
});

export const getBookingMessages = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isParticipant =
    req.user.role === 'ADMIN' ||
    booking.workerUserId.toString() === req.user._id.toString() ||
    booking.employerUserId.toString() === req.user._id.toString();
  if (!isParticipant) throw new AppError('Unauthorized.', 403);

  const messages = await Message.find({ bookingId: booking._id })
    .populate('senderId', 'name role profileImage')
    .sort({ createdAt: 1 })
    .lean();

  res.status(200).json({ success: true, messages });
});

export const sendBookingMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) throw new AppError('Message text is required.', 400);

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isWorker = booking.workerUserId.toString() === req.user._id.toString();
  const isEmployer = booking.employerUserId.toString() === req.user._id.toString();
  if (!isWorker && !isEmployer) throw new AppError('Unauthorized.', 403);

  const receiverId = isWorker ? booking.employerUserId : booking.workerUserId;

  const message = await Message.create({
    bookingId: booking._id,
    senderId: req.user._id,
    receiverId,
    text: text.trim(),
  });
  await message.populate('senderId', 'name role profileImage');

  const io = getIO();
  if (io) {
    io.to(`booking:${booking._id}`).emit('message:new', message);
  }

  await createNotification({
    userId: receiverId,
    title: `Message from ${req.user.name}`,
    message: text.trim().slice(0, 100),
    type: 'MESSAGE',
    link: isWorker ? '/employer/bookings' : '/worker/bookings',
  });

  res.status(201).json({ success: true, message });
});
