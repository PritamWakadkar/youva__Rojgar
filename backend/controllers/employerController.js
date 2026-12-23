import Employer from '../models/Employer.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

export const getMyEmployerProfile = asyncHandler(async (req, res) => {
  let employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) {
    employer = await Employer.create({
      userId: req.user._id,
      companyName: req.user.name,
      district: req.user.district,
      city: req.user.city,
    });
  }
  res.status(200).json({ success: true, employer });
});

export const updateMyEmployerProfile = asyncHandler(async (req, res) => {
  let employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) employer = new Employer({ userId: req.user._id });

  const allowed = ['companyName', 'employerType', 'gstNumber', 'address', 'district', 'city', 'description'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) employer[field] = req.body[field];
  }
  await employer.save();

  res.status(200).json({
    success: true,
    message: 'Employer profile updated successfully.',
    employer,
  });
});

export const getEmployerDashboard = asyncHandler(async (req, res) => {
  const employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) throw new AppError('Employer profile not found.', 404);

  const [
    totalJobs,
    activeJobs,
    totalApplications,
    hiredWorkers,
    activeBookings,
    completedBookings,
    spendingAgg,
    pendingPayAgg,
    recentJobs,
    recentApplications,
  ] = await Promise.all([
    Job.countDocuments({ employerId: employer._id }),
    Job.countDocuments({ employerId: employer._id, status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    Application.countDocuments({ employerId: employer._id }),
    Booking.countDocuments({
      employerId: employer._id,
      status: { $in: ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
    }),
    Booking.countDocuments({
      employerId: employer._id,
      status: { $in: ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'] },
    }),
    Booking.countDocuments({ employerId: employer._id, status: 'COMPLETED' }),
    Payment.aggregate([
      { $match: { employerId: employer._id, paymentStatus: { $in: ['SUCCESS', 'CAPTURED'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          employerId: employer._id,
          status: { $in: ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
          paymentStatus: { $in: ['UNPAID', 'PENDING', 'PARTIAL'] },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$amountPaid', 0] }] }],
            },
          },
        },
      },
    ]),
    Job.find({ employerId: employer._id }).sort({ createdAt: -1 }).limit(5).lean(),
    Application.find({ employerId: employer._id })
      .sort({ appliedAt: -1 })
      .limit(5)
      .populate('jobId', 'title dailyWage')
      .populate({
        path: 'workerId',
        select: 'categoryName dailyWage rating experience verificationStatus',
        populate: { path: 'userId', select: 'name profileImage district' },
      })
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalJobs,
      activeJobs,
      totalApplications,
      hiredWorkers,
      activeBookings,
      completedBookings,
      totalSpending: spendingAgg[0]?.total || 0,
      pendingPayments: pendingPayAgg[0]?.total || 0,
      verificationStatus: employer.verificationStatus,
    },
    recentJobs,
    recentApplications,
  });
});
