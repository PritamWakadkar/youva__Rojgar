import { body } from 'express-validator';

export const registerRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address.'),
  body('mobile')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please provide a valid 10-digit Indian mobile number.'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  body('role').optional().isIn(['WORKER', 'EMPLOYER']).withMessage('Role must be WORKER or EMPLOYER.'),
];

export const loginRules = [
  body('password').notEmpty().withMessage('Password is required.'),
];

export const jobRules = [
  body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Job title must be 3–140 characters.'),
  body('description').trim().isLength({ min: 10 }).withMessage('Please provide a detailed description.'),
  body('categoryName').trim().notEmpty().withMessage('Job category is required.'),
  body('location').trim().notEmpty().withMessage('Work location is required.'),
  body('dailyWage').isNumeric().custom((v) => Number(v) >= 100).withMessage('Daily wage must be at least ₹100.'),
  body('requiredWorkers').optional().isInt({ min: 1, max: 500 }).withMessage('Required workers must be 1–500.'),
  body('duration').optional().isInt({ min: 1, max: 365 }).withMessage('Duration must be 1–365 days.'),
  body('jobDate').notEmpty().withMessage('Start date is required.'),
];
