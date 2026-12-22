import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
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
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      maxlength: 2500,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    categoryName: {
      type: String,
      required: [true, 'Job category is required'],
      trim: true,
      index: true,
    },
    jobType: {
      type: String,
      enum: ['DAILY_WAGE', 'SHORT_TERM', 'CONTRACT', 'URGENT'],
      default: 'DAILY_WAGE',
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Work location is required'],
      trim: true,
    },
    district: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    village: {
      type: String,
      default: '',
      trim: true,
    },
    dailyWage: {
      type: Number,
      required: [true, 'Daily wage is required'],
      min: [100, 'Minimum daily wage is ₹100'],
      max: [50000, 'Wage exceeds maximum allowed'],
      index: true,
    },
    requiredWorkers: {
      type: Number,
      required: true,
      min: 1,
      max: 500,
      default: 1,
    },
    hiredWorkersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    jobDate: {
      type: Date,
      required: [true, 'Start date is required'],
      index: true,
    },
    duration: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
      default: 1,
    },
    workingHours: {
      type: String,
      default: '9:00 AM - 6:00 PM',
      trim: true,
    },
    requiredExperience: {
      type: Number,
      default: 0,
      min: 0,
    },
    requirements: {
      type: [String],
      default: [],
    },
    contactName: {
      type: String,
      default: '',
      trim: true,
    },
    contactMobile: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING_APPROVAL', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'],
      default: 'OPEN',
      index: true,
    },
    moderationNote: {
      type: String,
      default: '',
    },
    applicationCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ status: 1, categoryName: 1, district: 1, jobDate: 1 });
jobSchema.index({ title: 'text', description: 'text', location: 'text', categoryName: 'text' });

const Job = mongoose.model('Job', jobSchema);
export default Job;
