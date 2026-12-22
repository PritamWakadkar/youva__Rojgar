import mongoose from 'mongoose';

const employerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    companyName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 150,
    },
    employerType: {
      type: String,
      enum: ['INDIVIDUAL', 'CONTRACTOR', 'FARMER', 'COMPANY', 'BUILDER', 'SHOP_OWNER'],
      default: 'INDIVIDUAL',
    },
    gstNumber: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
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
    city: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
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
    totalSpent: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalJobsPosted: {
      type: Number,
      default: 0,
      min: 0,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
  },
  {
    timestamps: true,
  }
);

const Employer = mongoose.model('Employer', employerSchema);
export default Employer;
