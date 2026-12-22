import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import Employer from '../models/Employer.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, generateOtp } from '../utils/helpers.js';
import { sendEmail } from '../services/emailService.js';
import { sendOtpSms } from '../services/smsService.js';
import { notifyAdmins } from '../services/notificationService.js';
import { uploadImageBuffer } from '../services/uploadService.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const sendAuthResponse = (res, statusCode, user, profile = null, message = 'Success') => {
  const token = signToken(user);
  const cookieOptions = {
    expires: new Date(Date.now() + env.jwtCookieExpiresIn * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  };

  res.cookie('token', token, cookieOptions);
  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: user.toSafeJSON ? user.toSafeJSON() : user,
    profile,
  });
};

export const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    mobile,
    password,
    role,
    district = '',
    city = '',
    village = '',
    state = 'Maharashtra',
    address = '',
    preferredLanguage = 'en',
    // optional initial role fields
    categoryName,
    dailyWage,
    experience,
    skills,
    companyName,
    employerType,
  } = req.body;

  // Never allow public signup as ADMIN
  const safeRole = role === 'EMPLOYER' ? 'EMPLOYER' : 'WORKER';

  const existingEmail = await User.findOne({ email: email.toLowerCase() });
  if (existingEmail) throw new AppError('An account with this email already exists.', 409);

  const existingMobile = await User.findOne({ mobile });
  if (existingMobile) throw new AppError('An account with this mobile number already exists.', 409);

  const otp = generateOtp();
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    mobile,
    password,
    role: safeRole,
    district,
    city,
    village,
    state,
    address,
    preferredLanguage,
    otpCode: otp,
    otpExpires: new Date(Date.now() + 15 * 60 * 1000),
    otpPurpose: 'verify',
  });

  let profile = null;
  if (safeRole === 'WORKER') {
    profile = await Worker.create({
      userId: user._id,
      categoryName: categoryName || 'Helper',
      dailyWage: Number(dailyWage) || 500,
      experience: Number(experience) || 0,
      skills: Array.isArray(skills)
        ? skills
        : typeof skills === 'string' && skills.trim()
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      district,
      village,
      workLocation: [village, city, district].filter(Boolean).join(', '),
    });
    profile.profileCompletion = profile.computeProfileCompletion();
    await profile.save();
  } else {
    profile = await Employer.create({
      userId: user._id,
      companyName: companyName || name,
      employerType: employerType || 'INDIVIDUAL',
      address,
      district,
      city,
    });
  }

  // Best-effort OTP dispatch (never blocks registration)
  await sendOtpSms(mobile, otp, 'verify');
  await notifyAdmins({
    title: `New ${safeRole === 'WORKER' ? 'Worker' : 'Employer'} Registered`,
    message: `${user.name} (${user.district || 'India'}) joined Youva Rojgar.`,
    type: 'ADMIN',
    link: safeRole === 'WORKER' ? '/admin/workers' : '/admin/employers',
  });

  sendAuthResponse(res, 201, user, profile, 'Account created successfully.');
});

export const login = asyncHandler(async (req, res) => {
  const { identifier, email, mobile, password } = req.body;
  const loginValue = (identifier || email || mobile || '').trim().toLowerCase();

  if (!loginValue || !password) {
    throw new AppError('Please enter your email/mobile and password.', 400);
  }

  const query = loginValue.includes('@') ? { email: loginValue } : { mobile: loginValue };
  const user = await User.findOne(query).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid credentials. Please check your login details.', 401);
  }

  if (user.isBlocked) {
    throw new AppError('Your account has been suspended. Please contact support.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  let profile = null;
  if (user.role === 'WORKER') {
    profile = await Worker.findOne({ userId: user._id }).populate('category', 'name nameMr nameHi icon');
  } else if (user.role === 'EMPLOYER') {
    profile = await Employer.findOne({ userId: user._id });
  }

  sendAuthResponse(res, 200, user, profile, 'Logged in successfully.');
});

export const logout = asyncHandler(async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 1000),
    httpOnly: true,
    sameSite: 'lax',
  });
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'WORKER') {
    profile = await Worker.findOne({ userId: req.user._id }).populate('category', 'name nameMr nameHi icon');
  } else if (req.user.role === 'EMPLOYER') {
    profile = await Employer.findOne({ userId: req.user._id });
  }
  res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
    profile,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'address', 'state', 'district', 'city', 'village', 'preferredLanguage', 'profileImage'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toSafeJSON(),
  });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an image file.', 400);
  }
  const result = await uploadImageBuffer(req.file.buffer, 'youva-rojgar/avatars');
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { profileImage: result.url },
    { new: true }
  );
  res.status(200).json({
    success: true,
    message: 'Profile picture updated.',
    imageUrl: result.url,
    user: user.toSafeJSON(),
  });
});

export const sendOtp = asyncHandler(async (req, res) => {
  const { mobile, email, purpose = 'verify' } = req.body;
  const query = mobile ? { mobile } : email ? { email: email.toLowerCase() } : null;
  if (!query) throw new AppError('Please provide mobile or email.', 400);

  const user = await User.findOne(query);
  if (!user) throw new AppError('No account found with those details.', 404);

  const otp = generateOtp();
  user.otpCode = otp;
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  user.otpPurpose = purpose;
  await user.save({ validateBeforeSave: false });

  if (mobile) {
    await sendOtpSms(user.mobile, otp, purpose);
  } else {
    await sendEmail({
      to: user.email,
      subject: 'Your Youva Rojgar Verification Code',
      text: `Your OTP code is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your Youva Rojgar OTP code is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
    });
  }

  res.status(200).json({
    success: true,
    message: 'OTP sent if the provider is configured. In development, check server logs.',
  });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const { mobile, email, otp } = req.body;
  if (!otp) throw new AppError('OTP is required.', 400);

  const query = mobile ? { mobile } : email ? { email: email.toLowerCase() } : null;
  if (!query) throw new AppError('Please provide mobile or email.', 400);

  const user = await User.findOne(query).select('+otpCode +otpExpires +otpPurpose');
  if (!user || !user.otpCode || !user.otpExpires) {
    throw new AppError('Invalid or expired OTP.', 400);
  }

  if (user.otpExpires < new Date()) {
    throw new AppError('OTP has expired. Please request a new one.', 400);
  }

  if (user.otpCode !== String(otp).trim()) {
    throw new AppError('Incorrect OTP code.', 400);
  }

  if (mobile) user.isMobileVerified = true;
  if (email) user.isEmailVerified = true;
  if (user.otpPurpose === 'verify') user.isVerified = true;
  user.otpCode = undefined;
  user.otpExpires = undefined;
  user.otpPurpose = null;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Verification successful.',
    user: user.toSafeJSON(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new AppError('Please provide your email address.', 400);

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Avoid user enumeration
    return res.status(200).json({
      success: true,
      message: 'If an account exists for this email, a reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Youva Rojgar password',
    text: `Reset your password using this link (valid 30 minutes): ${resetUrl}`,
    html: `<p>Click the link below to reset your Youva Rojgar password (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  if (env.nodeEnv !== 'production') {
    console.log(`[PasswordReset:DevLink] ${user.email}: ${resetUrl}`);
  }

  res.status(200).json({
    success: true,
    message: 'If an account exists for this email, a reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Reset token is invalid or has expired.', 400);
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successfully. You can now log in.',
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    throw new AppError('Please provide current password and a new password (min 6 chars).', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});
