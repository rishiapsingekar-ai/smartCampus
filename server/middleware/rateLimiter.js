import rateLimit from 'express-rate-limit';
import { ERROR_CODES } from '../utils/constants.js';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.',
    code: ERROR_CODES.RATE_LIMITED,
  },
});

/**
 * Rate limiter for anonymous feedback.
 * Uses transient in-memory request tracking only; submitter identity is never persisted.
 */
export const feedbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many feedback submissions. Please wait a minute before trying again.',
    code: ERROR_CODES.RATE_LIMITED,
  },
});
