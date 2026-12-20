import { User, Student, Faculty } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/jwt.js';
import { ERROR_CODES, ROLES, USER_STATUS } from '../utils/constants.js';

const buildUserPayload = async (user) => {
  let profile = null;

  if (user.role === ROLES.STUDENT) {
    profile = await Student.findOne({ userId: user._id }).populate(
      'departmentId',
      'code name'
    );
  } else if (user.role === ROLES.FACULTY) {
    profile = await Faculty.findOne({ userId: user._id }).populate(
      'departmentId',
      'code name'
    );
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    profileId: profile ? profile._id : null,
    profile: profile || null,
  };
};

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+passwordHash'
  );

  if (!user || user.status !== USER_STATUS.ACTIVE) {
    throw new AppError(
      'Invalid email or password',
      401,
      ERROR_CODES.UNAUTHORIZED
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError(
      'Invalid email or password',
      401,
      ERROR_CODES.UNAUTHORIZED
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken({ sub: user._id.toString(), role: user.role });
  const userData = await buildUserPayload(user);

  res.status(200).json({
    success: true,
    data: {
      token,
      user: userData,
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError(
      'Current password is incorrect',
      400,
      ERROR_CODES.VALIDATION
    );
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});
