import { Feedback } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ERROR_CODES, FEEDBACK_STATUS } from '../utils/constants.js';

/**
 * Anonymous feedback submission.
 * Deliberately reads ONLY category and message from req.body.
 * Zero identity fields (studentId, userId, email, IP) are ever stored.
 */
export const submitFeedback = asyncHandler(async (req, res) => {
  const { category, message } = req.body;

  const feedback = await Feedback.create({
    category,
    message,
    status: FEEDBACK_STATUS.PENDING,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you. Your feedback has been submitted anonymously.',
    data: {
      id: feedback._id,
      category: feedback.category,
      status: feedback.status,
      createdAt: feedback.createdAt,
    },
  });
});

export const getFeedbackList = asyncHandler(async (req, res) => {
  const { status, category } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (category) filter.category = category;

  const items = await Feedback.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: items,
  });
});

export const updateFeedback = asyncHandler(async (req, res) => {
  const { status, adminResponse } = req.body;
  const update = {};

  if (status !== undefined) update.status = status;
  if (adminResponse !== undefined) {
    update.adminResponse = adminResponse;
    if (adminResponse.trim().length > 0) {
      update.respondedAt = new Date();
      if (!status) update.status = FEEDBACK_STATUS.RESPONDED;
    }
  }

  const item = await Feedback.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });

  if (!item) {
    throw new AppError('Feedback entry not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: item,
  });
});
