import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Worker from '../models/Worker.js';
import Employer from '../models/Employer.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { createNotification } from '../services/notificationService.js';

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment = '' } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);
  if (booking.status !== 'COMPLETED') {
    throw new AppError('You can only review completed bookings.', 400);
  }

  const isEmployer = booking.employerUserId.toString() === req.user._id.toString();
  const isWorker = booking.workerUserId.toString() === req.user._id.toString();
  if (!isEmployer && !isWorker) throw new AppError('Unauthorized.', 403);

  const reviewerRole = isEmployer ? 'EMPLOYER' : 'WORKER';
  const existing = await Review.findOne({ bookingId: booking._id, reviewerRole });
  if (existing) throw new AppError('You have already reviewed this booking.', 409);

  const review = await Review.create({
    workerId: booking.workerId,
    employerId: booking.employerId,
    bookingId: booking._id,
    reviewerRole,
    rating: Math.min(5, Math.max(1, Number(rating))),
    comment,
  });

  if (reviewerRole === 'EMPLOYER') {
    const agg = await Review.aggregate([
      { $match: { workerId: booking.workerId, reviewerRole: 'EMPLOYER' } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await Worker.findByIdAndUpdate(booking.workerId, {
      rating: Number((agg[0]?.avg || rating).toFixed(1)),
      reviewCount: agg[0]?.count || 1,
    });
    await createNotification({
      userId: booking.workerUserId,
      title: 'New Review Received',
      message: `You received a ${review.rating}-star review for "${booking.workTitle}".`,
      type: 'REVIEW',
      link: '/worker/reviews',
    });
  } else {
    const agg = await Review.aggregate([
      { $match: { employerId: booking.employerId, reviewerRole: 'WORKER' } },
      { $group: { _id: null, avg: { $avg: '$rating' } } },
    ]);
    await Employer.findByIdAndUpdate(booking.employerId, {
      rating: Number((agg[0]?.avg || rating).toFixed(1)),
    });
  }

  res.status(201).json({ success: true, message: 'Review submitted. Thank you!', review });
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'WORKER' && req.workerProfile) {
    filter.workerId = req.workerProfile._id;
    filter.reviewerRole = 'EMPLOYER';
  } else if (req.user.role === 'EMPLOYER' && req.employerProfile) {
    filter.employerId = req.employerProfile._id;
  }

  const reviews = await Review.find(filter)
    .populate('employerId', 'companyName')
    .populate({
      path: 'workerId',
      select: 'categoryName',
      populate: { path: 'userId', select: 'name profileImage' },
    })
    .populate('bookingId', 'workTitle')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, reviews });
});
