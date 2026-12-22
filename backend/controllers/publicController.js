import Category from '../models/Category.js';
import Worker from '../models/Worker.js';
import Employer from '../models/Employer.js';
import Job from '../models/Job.js';
import Booking from '../models/Booking.js';
import { asyncHandler } from '../utils/helpers.js';

export const getPublicStats = asyncHandler(async (req, res) => {
  const [workersCount, employersCount, openJobsCount, completedBookingsCount, verifiedWorkers] =
    await Promise.all([
      Worker.countDocuments(),
      Employer.countDocuments(),
      Job.countDocuments({ status: 'OPEN' }),
      Booking.countDocuments({ status: 'COMPLETED' }),
      Worker.countDocuments({ verificationStatus: 'VERIFIED' }),
    ]);

  res.status(200).json({
    success: true,
    stats: {
      workersCount,
      employersCount,
      openJobsCount,
      completedBookingsCount,
      verifiedWorkers,
    },
  });
});

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();

  const workerCounts = await Worker.aggregate([
    { $group: { _id: '$categoryName', count: { $sum: 1 } } },
  ]);
  const jobCounts = await Job.aggregate([
    { $match: { status: 'OPEN' } },
    { $group: { _id: '$categoryName', count: { $sum: 1 } } },
  ]);

  const wMap = Object.fromEntries(workerCounts.map((c) => [c._id, c.count]));
  const jMap = Object.fromEntries(jobCounts.map((c) => [c._id, c.count]));

  const enriched = categories.map((cat) => ({
    ...cat,
    availableWorkers: wMap[cat.name] || 0,
    openJobs: jMap[cat.name] || 0,
  }));

  res.status(200).json({ success: true, categories: enriched });
});

export const getHomepageData = asyncHandler(async (req, res) => {
  const [categories, featuredWorkers, latestJobs, workersCount, employersCount, openJobsCount, completedBookingsCount] =
    await Promise.all([
      Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).limit(14).lean(),
      Worker.find({ availability: 'AVAILABLE' })
        .sort({ verificationStatus: -1, rating: -1, completedJobs: -1 })
        .limit(6)
        .populate('userId', 'name profileImage district city village isVerified')
        .lean(),
      Job.find({ status: 'OPEN' })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('employerId', 'companyName employerType verificationStatus')
        .lean(),
      Worker.countDocuments(),
      Employer.countDocuments(),
      Job.countDocuments({ status: 'OPEN' }),
      Booking.countDocuments({ status: 'COMPLETED' }),
    ]);

  const workerCounts = await Worker.aggregate([
    { $group: { _id: '$categoryName', count: { $sum: 1 } } },
  ]);
  const wMap = Object.fromEntries(workerCounts.map((c) => [c._id, c.count]));

  res.status(200).json({
    success: true,
    categories: categories.map((c) => ({ ...c, availableWorkers: wMap[c.name] || 0 })),
    featuredWorkers,
    latestJobs,
    stats: {
      workersCount,
      employersCount,
      openJobsCount,
      completedBookingsCount,
    },
  });
});

export const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, mobile, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ success: false, message: 'Name and message are required.' });
  }
  console.log('[ContactForm]', { name, email, mobile, message: message.slice(0, 200) });
  res.status(200).json({
    success: true,
    message: 'Thank you for reaching out. Our team will get back to you shortly.',
  });
});
