import { validationResult } from 'express-validator';
import { ERROR_CODES } from '../utils/constants.js';

export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: result.array()[0].msg || 'Validation failed',
      code: ERROR_CODES.VALIDATION,
      errors: result.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
      })),
    });
  }
  next();
};
