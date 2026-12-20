import mongoose from 'mongoose';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUS } from '../utils/constants.js';

/**
 * STRICT ANONYMITY DESIGN:
 * This schema deliberately contains ZERO identity fields.
 * Never add studentId, userId, email, ip, or any submitter metadata.
 */
const feedbackSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: FEEDBACK_CATEGORIES,
      required: [true, 'Category is required'],
    },
    message: {
      type: String,
      required: [true, 'Feedback message is required'],
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: Object.values(FEEDBACK_STATUS),
      default: FEEDBACK_STATUS.PENDING,
    },
    adminResponse: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    strict: true,
  }
);

feedbackSchema.index({ createdAt: -1 });
feedbackSchema.index({ status: 1, createdAt: -1 });

export const Feedback = mongoose.model('Feedback', feedbackSchema);
export default Feedback;
