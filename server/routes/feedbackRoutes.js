import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  submitFeedback,
  getFeedbackList,
  updateFeedback,
} from '../controllers/feedbackController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { feedbackLimiter } from '../middleware/rateLimiter.js';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUS,
  ROLES,
} from '../utils/constants.js';

// Student submission route mounted at /api/feedback
export const feedbackRouter = Router();
feedbackRouter.post(
  '/',
  authenticate,
  allowRoles(ROLES.STUDENT),
  feedbackLimiter,
  [
    body('category')
      .isIn(FEEDBACK_CATEGORIES)
      .withMessage('Please select a valid feedback category'),
    body('message')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Feedback message must be between 10 and 2000 characters'),
  ],
  validate,
  submitFeedback
);

// Admin management routes mounted at /api/admin/feedback
export const adminFeedbackRouter = Router();
adminFeedbackRouter.use(authenticate, allowRoles(ROLES.ADMIN));

adminFeedbackRouter.get('/', getFeedbackList);

adminFeedbackRouter.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid feedback ID'),
    body('status').optional().isIn(Object.values(FEEDBACK_STATUS)),
    body('adminResponse').optional().trim().isLength({ max: 2000 }),
  ],
  validate,
  updateFeedback
);

export default feedbackRouter;
