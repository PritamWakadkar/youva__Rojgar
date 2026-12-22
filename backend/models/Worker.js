import mongoose from 'mongoose';

const portfolioItemSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 120 },
    imageUrl: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 400 },
  },
  { _id: true }
);

const workerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    skills: {
      type: [String],
      default: [],
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    categoryName: {
      type: String,
      default: 'Helper',
      trim: true,
      index: true,
    },
    experience: {
      type: Number,
      default: 0,
      min: 0,
      max: 60,
    },
    dailyWage: {
      type: Number,
      default: 500,
      min: 100,
      max: 25000,
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1200,
    },
    availability: {
      type: String,
      enum: ['AVAILABLE', 'BUSY', 'UNAVAILABLE'],
      default: 'AVAILABLE',
      index: true,
    },
    workLocation: {
      type: String,
      default: '',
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
    languagesSpoken: {
      type: [String],
      default: ['Marathi', 'Hindi'],
    },
    portfolio: {
      type: [portfolioItemSchema],
      default: [],
    },
    idProofType: {
      type: String,
      enum: ['AADHAAR', 'PAN', 'VOTER_ID', 'DRIVING_LICENSE', 'NONE'],
      default: 'NONE',
    },
    idProofUrl: {
      type: String,
      default: '',
      select: false,
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    verificationNote: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedJobs: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    profileCompletion: {
      type: Number,
      default: 20,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

workerSchema.index({ categoryName: 1, district: 1, availability: 1, dailyWage: 1 });
workerSchema.index({ skills: 'text', description: 'text', workLocation: 'text', categoryName: 'text' });

workerSchema.methods.computeProfileCompletion = function () {
  let score = 20; // base account
  if (this.category || this.categoryName) score += 15;
  if (this.skills && this.skills.length > 0) score += 15;
  if (this.dailyWage >= 100) score += 10;
  if (this.experience > 0) score += 10;
  if (this.description && this.description.length >= 20) score += 15;
  if (this.workLocation || this.district) score += 10;
  if (this.portfolio && this.portfolio.length > 0) score += 5;
  return Math.min(100, score);
};

const Worker = mongoose.model('Worker', workerSchema);
export default Worker;
