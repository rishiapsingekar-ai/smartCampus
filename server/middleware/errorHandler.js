import { ERROR_CODES } from '../utils/constants.js';

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code || ERROR_CODES.INTERNAL;
  let details = err.details || undefined;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    code = ERROR_CODES.VALIDATION;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages[0] || 'Validation error';
    code = ERROR_CODES.VALIDATION;
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `Duplicate value for ${fields.join(', ')}`
      : 'Resource already exists';
    code = ERROR_CODES.CONFLICT;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token';
    code = ERROR_CODES.UNAUTHORIZED;
  }

  const payload = {
    success: false,
    message,
    code,
  };

  if (details) {
    payload.details = details;
  }

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json(payload);
};

export default errorHandler;
