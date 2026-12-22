import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    platformName: {
      type: String,
      default: 'Youva Rojgar',
    },
    commissionPercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 30,
    },
    requireJobApproval: {
      type: Boolean,
      default: false,
    },
    supportEmail: {
      type: String,
      default: 'support@youvarojgar.in',
    },
    supportPhone: {
      type: String,
      default: '+91 98765 43210',
    },
    emailNotificationsEnabled: {
      type: Boolean,
      default: true,
    },
    smsNotificationsEnabled: {
      type: Boolean,
      default: false,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;
