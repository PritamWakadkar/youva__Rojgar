import Job from '../models/Job.js';
import Employer from '../models/Employer.js';
import Category from '../models/Category.js';
import { AppError, asyncHandler, generatePagination, sanitizeRegex } from '../utils/helpers.js';
import { getPlatformSettings } from '../services/settingService.js';
import { notifyAdmins } from '../services/notificationService.js';

export const listJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = generatePagination(req.query);
  const {
    search,
    category,
    location,
    district,
    minWage,
    maxWage,
    jobType,
    date,
    maxExperience,
    status = 'OPEN',
    sort = '-createdAt',
  } = req.query;

  const filter = {};
  if (status && status !== 'ALL') {
    filter.status = status;
  }
  if (category && category !== 'ALL') {
    filter.categoryName = new RegExp(`^${sanitizeRegex(category)}$`, 'i');
  }
  if (district) filter.district = new RegExp(sanitizeRegex(district), 'i');
  if (location) {
    const rx = new RegExp(sanitizeRegex(location), 'i');
    filter.$or = [{ location: rx }, { district: rx }, { village: rx }];
  }
  if (jobType && jobType !== 'ALL') {
    filter.jobType = jobType;
  }
  if (minWage || maxWage) {
    filter.dailyWage = {};
    if (minWage) filter.dailyWage.$gte = Number(minWage);
    if (maxWage) filter.dailyWage.$lte = Number(maxWage);
  }
  if (maxExperience !== undefined && maxExperience !== '') {
    filter.requiredExperience = { $lte: Number(maxExperience) };
  }
  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    filter.jobDate = { $gte: start };
  }
  if (search) {
    const rx = new RegExp(sanitizeRegex(search), 'i');
    const searchClause = [
      { title: rx },
      { description: rx },
      { categoryName: rx },
      { location: rx },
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
    '-createdAt': { createdAt: -1 },
    'wage-desc': { dailyWage: -1 },
    'wage-asc': { dailyWage: 1 },
    date: { jobDate: 1 },
  };

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('employerId', 'companyName employerType verificationStatus district')
      .populate('category', 'name nameMr nameHi icon')
      .sort(sortMap[sort] || sortMap['-createdAt'])
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    jobs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  });
});

export const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('employerId', 'companyName employerType verificationStatus district city')
    .populate('category', 'name nameMr nameHi icon')
    .lean();

  if (!job) throw new AppError('Job not found.', 404);
  res.status(200).json({ success: true, job });
});

export const getMyJobs = asyncHandler(async (req, res) => {
  const employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) throw new AppError('Employer profile not found.', 404);

  const jobs = await Job.find({ employerId: employer._id }).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, jobs });
});

export const createJob = asyncHandler(async (req, res) => {
  let employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) {
    employer = await Employer.create({ userId: req.user._id, companyName: req.user.name });
  }

  const settings = await getPlatformSettings();

  const {
    title,
    description,
    category,
    categoryName,
    jobType = 'DAILY_WAGE',
    location,
    district = '',
    village = '',
    dailyWage,
    requiredWorkers = 1,
    jobDate,
    duration = 1,
    workingHours = '9:00 AM - 6:00 PM',
    requiredExperience = 0,
    requirements = [],
    contactName,
    contactMobile,
  } = req.body;

  let resolvedCatId = null;
  let resolvedCatName = categoryName || '';
  if (category) {
    const catDoc = await Category.findById(category);
    if (catDoc) {
      resolvedCatId = catDoc._id;
      resolvedCatName = catDoc.name;
    }
  } else if (categoryName) {
    const catDoc = await Category.findOne({ name: categoryName });
    if (catDoc) resolvedCatId = catDoc._id;
  }

  const parsedReqs = Array.isArray(requirements)
    ? requirements.map((r) => String(r).trim()).filter(Boolean)
    : typeof requirements === 'string' && requirements.trim()
    ? requirements.split(',').map((r) => r.trim()).filter(Boolean)
    : [];

  const job = await Job.create({
    employerId: employer._id,
    employerUserId: req.user._id,
    title,
    description,
    category: resolvedCatId,
    categoryName: resolvedCatName || 'Helper',
    jobType,
    location,
    district: district || employer.district || req.user.district,
    village,
    dailyWage: Number(dailyWage),
    requiredWorkers: Number(requiredWorkers),
    jobDate: new Date(jobDate),
    duration: Number(duration),
    workingHours,
    requiredExperience: Number(requiredExperience) || 0,
    requirements: parsedReqs,
    contactName: contactName || req.user.name,
    contactMobile: contactMobile || req.user.mobile,
    status: settings.requireJobApproval ? 'PENDING_APPROVAL' : 'OPEN',
  });

  employer.totalJobsPosted += 1;
  await employer.save();

  await notifyAdmins({
    title: 'New Job Posted',
    message: `${job.title} (${job.categoryName}) posted by ${employer.companyName || req.user.name}.`,
    type: 'JOB',
    link: '/admin/jobs',
  });

  res.status(201).json({
    success: true,
    message: settings.requireJobApproval
      ? 'Job submitted for admin approval.'
      : 'Job published successfully.',
    job,
  });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found.', 404);

  if (
    req.user.role !== 'ADMIN' &&
    job.employerUserId.toString() !== req.user._id.toString()
  ) {
    throw new AppError('You can only edit your own job posts.', 403);
  }

  const allowed = [
    'title',
    'description',
    'categoryName',
    'jobType',
    'location',
    'district',
    'village',
    'dailyWage',
    'requiredWorkers',
    'jobDate',
    'duration',
    'workingHours',
    'requiredExperience',
    'requirements',
    'contactName',
    'contactMobile',
    'status',
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (key === 'requirements' && typeof req.body[key] === 'string') {
        job[key] = req.body[key].split(',').map((s) => s.trim()).filter(Boolean);
      } else {
        job[key] = req.body[key];
      }
    }
  }
  await job.save();

  res.status(200).json({ success: true, message: 'Job updated successfully.', job });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found.', 404);

  if (
    req.user.role !== 'ADMIN' &&
    job.employerUserId.toString() !== req.user._id.toString()
  ) {
    throw new AppError('You can only delete your own job posts.', 403);
  }

  await job.deleteOne();
  res.status(200).json({ success: true, message: 'Job deleted successfully.' });
});
