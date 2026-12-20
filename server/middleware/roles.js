import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';

export const allowRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError('Authentication required', 401, ERROR_CODES.UNAUTHORIZED)
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to access this resource',
          403,
          ERROR_CODES.FORBIDDEN
        )
      );
    }

    next();
  };
};
