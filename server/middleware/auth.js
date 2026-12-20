import { verifyToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, ROLES, USER_STATUS } from '../utils/constants.js';
import { User, Student, Faculty } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError(
      'Authentication token required',
      401,
      ERROR_CODES.UNAUTHORIZED
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError(
      'Authentication token required',
      401,
      ERROR_CODES.UNAUTHORIZED
    );
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new AppError(
      'Invalid or expired authentication token',
      401,
      ERROR_CODES.UNAUTHORIZED
    );
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.status !== USER_STATUS.ACTIVE) {
    throw new AppError(
      'Account not found or inactive',
      401,
      ERROR_CODES.UNAUTHORIZED
    );
  }

  const authUser = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    profileId: null,
    profile: null,
  };

  if (user.role === ROLES.STUDENT) {
    const student = await Student.findOne({ userId: user._id }).populate(
      'departmentId',
      'code name'
    );
    if (student) {
      authUser.profileId = student._id;
      authUser.profile = student;
    }
  } else if (user.role === ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ userId: user._id }).populate(
      'departmentId',
      'code name'
    );
    if (faculty) {
      authUser.profileId = faculty._id;
      authUser.profile = faculty;
    }
  }

  req.user = authUser;
  next();
});
