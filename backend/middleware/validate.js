import { validationResult } from 'express-validator';
import { AppError } from '../utils/helpers.js';

export const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(new AppError(errors[0].message, 400, errors));
  }
  next();
};
