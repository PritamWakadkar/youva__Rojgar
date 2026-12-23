import Application from '../models/Application.js';
import Job from '../models/Job.js';
import Worker from '../models/Worker.js';
import Employer from '../models/Employer.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { createNotification } from '../services/notificationService.js';
import { getPlatformSettings } from '../services/settingService.js';
import { getEffectiveCommissionPercent } from '../config/plans.js';

export const applyForJob = asyncHandler(async (req, res) => {
  const { jobId, coverNote = '', proposedWage } = req.body;
  const worker = await Worker.findOne({ userId: req.user._id });
  if (!worker) throw new AppError('Worker profile not found.', 404);

  const job = await Job.findById(jobId);
  if (!job) throw new AppError('Job not found.', 404);
  if (job.status !== 'OPEN') throw new AppError('This job is no longer accepting applications.', 400);

  const exists = await Application.findOne({ jobId: job._id, workerId: worker._id });
  if (exists) throw new AppError('You have already applied for this job.', 409);

  const application = await Application.create({
    jobId: job._id,
    workerId: worker._id,
    workerUserId: req.user._id,
    employerId: job.employerId,
    employerUserId: job.employerUserId,
    coverNote,
    proposedWage: proposedWage ? Number(proposedWage) : job.dailyWage,
  });

  job.applicationCount += 1;
  await job.save();

  await createNotification({
    userId: job.employerUserId,
    title: 'New Job Application',
    message: `${req.user.name} applied for "${job.title}".`,
    type: 'APPLICATION',
    link: '/employer/applications',
    metadata: { jobId: job._id, applicationId: application._id },
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    application,
  });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const worker = await Worker.findOne({ userId: req.user._id });
  if (!worker) throw new AppError('Worker profile not found.', 404);

  const applications = await Application.find({ workerId: worker._id })
    .populate({
      path: 'jobId',
      select: 'title categoryName dailyWage location district jobDate duration status employerId',
      populate: { path: 'employerId', select: 'companyName employerType verificationStatus' },
    })
    .sort({ appliedAt: -1 })
    .lean();

  res.status(200).json({ success: true, applications });
});

export const withdrawApplication = asyncHandler(async (req, res) => {
  const worker = await Worker.findOne({ userId: req.user._id });
  const application = await Application.findOne({
    _id: req.params.id,
    workerId: worker._id,
  });
  if (!application) throw new AppError('Application not found.', 404);
  if (application.applicationStatus === 'HIRED') {
    throw new AppError('Cannot withdraw an application that is already hired.', 400);
  }
  application.applicationStatus = 'WITHDRAWN';
  await application.save();

  res.status(200).json({ success: true, message: 'Application withdrawn.', application });
});

export const getEmployerApplications = asyncHandler(async (req, res) => {
  const employer = await Employer.findOne({ userId: req.user._id });
  if (!employer) throw new AppError('Employer profile not found.', 404);

  const filter = { employerId: employer._id };
  if (req.query.jobId) filter.jobId = req.query.jobId;
  if (req.query.status && req.query.status !== 'ALL') {
    filter.applicationStatus = req.query.status;
  }

  const applications = await Application.find(filter)
    .populate('jobId', 'title categoryName dailyWage location jobDate duration status')
    .populate({
      path: 'workerId',
      select: 'categoryName skills experience dailyWage rating completedJobs verificationStatus district availability',
      populate: { path: 'userId', select: 'name profileImage district village isVerified' },
    })
    .sort({ appliedAt: -1 })
    .lean();

  res.status(200).json({ success: true, applications });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, agreedDailyWage } = req.body;
  const employer = await Employer.findOne({ userId: req.user._id });
  const application = await Application.findOne({
    _id: req.params.id,
    employerId: employer._id,
  }).populate('jobId');

  if (!application) throw new AppError('Application not found.', 404);
  if (!['SHORTLISTED', 'HIRED', 'REJECTED'].includes(status)) {
    throw new AppError('Invalid application status.', 400);
  }

  application.applicationStatus = status;
  application.respondedAt = new Date();
  await application.save();

  let booking = null;
  if (status === 'HIRED') {
    const settings = await getPlatformSettings();
    const effectiveCommissionPercent = getEffectiveCommissionPercent(
      settings.commissionPercent,
      req.user.subscription
    );
    const job = application.jobId;
    const dailyWage = Number(agreedDailyWage) || application.proposedWage || job.dailyWage;
    const totalDays = job.duration || 1;
    const totalAmount = Math.round(dailyWage * totalDays);
    const commissionAmount = Math.round((totalAmount * effectiveCommissionPercent) / 100);
    const workerNetAmount = Math.max(0, totalAmount - commissionAmount);

    const startDate = new Date(job.jobDate || Date.now());
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + totalDays - 1);

    booking = await Booking.create({
      jobId: job._id,
      workerId: application.workerId,
      workerUserId: application.workerUserId,
      employerId: employer._id,
      employerUserId: req.user._id,
      workTitle: job.title,
      workLocation: job.location,
      agreedDailyWage: dailyWage,
      startDate,
      endDate,
      totalDays,
      totalAmount,
      commissionPercent: effectiveCommissionPercent,
      commissionAmount,
      workerNetAmount,
      paymentPlan: 'FULL',
      advancePercent: 0,
      advanceAmount: 0,
      amountPaid: 0,
      remainingAmount: totalAmount,
      initiatedBy: 'APPLICATION',
      status: 'ACCEPTED',
    });

    await Job.findByIdAndUpdate(job._id, { $inc: { hiredWorkersCount: 1 } });
  }

  await createNotification({
    userId: application.workerUserId,
    title:
      status === 'HIRED'
        ? 'You are Hired!'
        : status === 'SHORTLISTED'
        ? 'Application Shortlisted'
        : 'Application Update',
    message:
      status === 'HIRED'
        ? `Congratulations! You have been hired for "${application.jobId.title}".`
        : status === 'SHORTLISTED'
        ? `Your application for "${application.jobId.title}" has been shortlisted.`
        : `Your application for "${application.jobId.title}" was not selected.`,
    type: status === 'HIRED' ? 'BOOKING' : 'APPLICATION',
    link: status === 'HIRED' ? '/worker/bookings' : '/worker/applications',
  });

  res.status(200).json({
    success: true,
    message: `Application marked as ${status}.`,
    application,
    booking,
  });
});
