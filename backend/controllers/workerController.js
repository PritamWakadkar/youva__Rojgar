import Worker from '../models/Worker.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Application from '../models/Application.js';
import Payout from '../models/Payout.js';
import Job from '../models/Job.js';
import { AppError, asyncHandler, generatePagination, sanitizeRegex } from '../utils/helpers.js';
import { uploadImageBuffer } from '../services/uploadService.js';

export const listWorkers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = generatePagination(req.query);
  const {
    search,
    category,
    location,
    district,
    village,
    minWage,
    maxWage,
    minExperience,
    availability,
    minRating,
    verifiedOnly,
    sort = '-rating',
  } = req.query;

  const filter = {};
  if (category && category !== 'ALL') {
    filter.categoryName = new RegExp(`^${sanitizeRegex(category)}$`, 'i');
  }
  if (district) filter.district = new RegExp(sanitizeRegex(district), 'i');
  if (village) filter.village = new RegExp(sanitizeRegex(village), 'i');
  if (location) {
    const rx = new RegExp(sanitizeRegex(location), 'i');
    filter.$or = [{ workLocation: rx }, { district: rx }, { village: rx }];
  }
  if (availability && availability !== 'ALL') {
    filter.availability = availability;
  }
  if (verifiedOnly === 'true') {
    filter.verificationStatus = 'VERIFIED';
  }
  if (minWage || maxWage) {
    filter.dailyWage = {};
    if (minWage) filter.dailyWage.$gte = Number(minWage);
    if (maxWage) filter.dailyWage.$lte = Number(maxWage);
  }
  if (minExperience) {
    filter.experience = { $gte: Number(minExperience) };
  }
  if (minRating) {
    filter.rating = { $gte: Number(minRating) };
  }
  if (search) {
    const rx = new RegExp(sanitizeRegex(search), 'i');
    const searchClause = [
      { categoryName: rx },
      { skills: rx },
      { description: rx },
      { workLocation: rx },
      { district: rx },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const sortMap = {
    '-rating': { rating: -1, completedJobs: -1 },
    'wage-asc': { dailyWage: 1 },
    'wage-desc': { dailyWage: -1 },
    'exp-desc': { experience: -1 },
    newest: { createdAt: -1 },
  };

  const [workers, total] = await Promise.all([
    Worker.find(filter)
      .populate('userId', 'name profileImage district city village state isVerified isBlocked')
      .populate('category', 'name nameMr nameHi icon')
      .sort(sortMap[sort] || sortMap['-rating'])
      .skip(skip)
      .limit(limit)
      .lean(),
    Worker.countDocuments(filter),
  ]);

  const activeWorkers = workers.filter((w) => w.userId && !w.userId.isBlocked);

  res.status(200).json({
    success: true,
    workers: activeWorkers,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  });
});

export const getWorkerById = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id)
    .populate('userId', 'name profileImage district city village state isVerified mobile email createdAt')
    .populate('category', 'name nameMr nameHi icon')
    .lean();

  if (!worker) throw new AppError('Worker profile not found.', 404);

  // Only reveal direct mobile/email if authenticated as owner, admin, or employer with booking
  let canViewContact = false;
  if (req.user) {
    if (
      req.user.role === 'ADMIN' ||
      req.user._id.toString() === worker.userId._id.toString()
    ) {
      canViewContact = true;
    } else if (req.user.role === 'EMPLOYER') {
      const hasBooking = await Booking.exists({
        workerId: worker._id,
        employerUserId: req.user._id,
        status: { $in: ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
      });
      canViewContact = Boolean(hasBooking);
    }
  }

  if (!canViewContact && worker.userId) {
    const rawMobile = worker.userId.mobile || '';
    worker.userId.mobile = rawMobile ? `******${rawMobile.slice(-4)}` : '';
    worker.userId.email = '';
  }

  const reviews = await Review.find({ workerId: worker._id, reviewerRole: 'EMPLOYER' })
    .populate('employerId', 'companyName employerType')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.status(200).json({
    success: true,
    worker,
    reviews,
    canViewContact,
  });
});

export const getMyWorkerProfile = asyncHandler(async (req, res) => {
  let worker = await Worker.findOne({ userId: req.user._id }).populate('category', 'name nameMr nameHi icon');
  if (!worker) {
    worker = await Worker.create({
      userId: req.user._id,
      district: req.user.district,
      village: req.user.village,
    });
  }
  res.status(200).json({ success: true, worker });
});

export const updateMyWorkerProfile = asyncHandler(async (req, res) => {
  let worker = await Worker.findOne({ userId: req.user._id });
  if (!worker) {
    worker = new Worker({ userId: req.user._id });
  }

  const {
    skills,
    category,
    categoryName,
    experience,
    dailyWage,
    description,
    availability,
    workLocation,
    district,
    village,
    languagesSpoken,
    idProofType,
  } = req.body;

  if (skills !== undefined) {
    worker.skills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills).split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (category) {
    const catDoc = await Category.findById(category);
    if (catDoc) {
      worker.category = catDoc._id;
      worker.categoryName = catDoc.name;
    }
  } else if (categoryName) {
    worker.categoryName = categoryName;
    const catDoc = await Category.findOne({ name: categoryName });
    if (catDoc) worker.category = catDoc._id;
  }
  if (experience !== undefined) worker.experience = Math.max(0, Number(experience) || 0);
  if (dailyWage !== undefined) worker.dailyWage = Math.max(100, Number(dailyWage) || 500);
  if (description !== undefined) worker.description = description;
  if (availability !== undefined) worker.availability = availability;
  if (workLocation !== undefined) worker.workLocation = workLocation;
  if (district !== undefined) worker.district = district;
  if (village !== undefined) worker.village = village;
  if (languagesSpoken !== undefined) {
    worker.languagesSpoken = Array.isArray(languagesSpoken)
      ? languagesSpoken
      : String(languagesSpoken).split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (idProofType !== undefined) worker.idProofType = idProofType;

  worker.profileCompletion = worker.computeProfileCompletion();
  await worker.save();
  await worker.populate('category', 'name nameMr nameHi icon');

  res.status(200).json({
    success: true,
    message: 'Worker profile updated successfully.',
    worker,
  });
});

export const addPortfolioItem = asyncHandler(async (req, res) => {
  const worker = await Worker.findOne({ userId: req.user._id });
  if (!worker) throw new AppError('Worker profile not found.', 404);

  let imageUrl = req.body.imageUrl || '';
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer, 'youva-rojgar/portfolio');
    imageUrl = uploaded.url;
  }
  if (!imageUrl) throw new AppError('Portfolio image is required.', 400);

  worker.portfolio.push({
    title: req.body.title || 'Work Sample',
    description: req.body.description || '',
    imageUrl,
  });
  worker.profileCompletion = worker.computeProfileCompletion();
  await worker.save();

  res.status(201).json({ success: true, message: 'Portfolio item added.', worker });
});

export const getWorkerDashboard = asyncHandler(async (req, res) => {
  const worker = await Worker.findOne({ userId: req.user._id });
  if (!worker) throw new AppError('Worker profile not found.', 404);

  const [
    availableJobs,
    appliedJobs,
    acceptedJobs,
    activeBookings,
    completedJobs,
    pendingPayoutAgg,
    paidPayoutAgg,
    recentBookings,
    recentApplications,
  ] = await Promise.all([
    Job.countDocuments({ status: 'OPEN' }),
    Application.countDocuments({ workerId: worker._id }),
    Application.countDocuments({ workerId: worker._id, applicationStatus: 'HIRED' }),
    Booking.countDocuments({
      workerId: worker._id,
      status: { $in: ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'] },
    }),
    Booking.countDocuments({ workerId: worker._id, status: 'COMPLETED' }),
    Payout.aggregate([
      { $match: { workerId: worker._id, payoutStatus: { $in: ['PENDING', 'PROCESSING'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payout.aggregate([
      { $match: { workerId: worker._id, payoutStatus: 'PAID' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Booking.find({ workerId: worker._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('employerId', 'companyName employerType')
      .populate('employerUserId', 'name district')
      .lean(),
    Application.find({ workerId: worker._id })
      .sort({ appliedAt: -1 })
      .limit(5)
      .populate('jobId', 'title categoryName dailyWage location jobDate status')
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      profileCompletion: worker.profileCompletion || worker.computeProfileCompletion(),
      availableJobs,
      appliedJobs,
      acceptedJobs,
      activeBookings,
      completedJobs,
      totalEarnings: paidPayoutAgg[0]?.total || worker.totalEarnings || 0,
      pendingPayouts: pendingPayoutAgg[0]?.total || 0,
      rating: worker.rating,
      verificationStatus: worker.verificationStatus,
    },
    recentBookings,
    recentApplications,
  });
});

export const getWorkerEarnings = asyncHandler(async (req, res) => {
  const worker = await Worker.findOne({ userId: req.user._id });
  if (!worker) throw new AppError('Worker profile not found.', 404);

  const payouts = await Payout.find({ workerId: worker._id })
    .populate('bookingId', 'workTitle startDate endDate agreedDailyWage totalDays')
    .sort({ createdAt: -1 })
    .lean();

  const totalEarned = payouts
    .filter((p) => p.payoutStatus === 'PAID')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingPayout = payouts
    .filter((p) => ['PENDING', 'PROCESSING'].includes(p.payoutStatus))
    .reduce((sum, p) => sum + p.amount, 0);

  res.status(200).json({
    success: true,
    summary: { totalEarned, pendingPayout, count: payouts.length },
    payouts,
  });
});
