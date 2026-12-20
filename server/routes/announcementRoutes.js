import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createAnnouncement,
  getAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ANNOUNCEMENT_AUDIENCE, ROLES } from '../utils/constants.js';

const router = Router();

router.use(authenticate);

router.get('/', getAnnouncements);

router.post(
  '/',
  allowRoles(ROLES.ADMIN),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('body').trim().notEmpty().withMessage('Body is required'),
    body('audience')
      .optional()
      .isIn(Object.values(ANNOUNCEMENT_AUDIENCE))
      .withMessage('Invalid audience'),
    body('targetIds').optional().isArray(),
    body('expiresAt').optional({ nullable: true }).isISO8601(),
    body('pinned').optional().isBoolean(),
  ],
  validate,
  createAnnouncement
);

router.patch(
  '/:id',
  allowRoles(ROLES.ADMIN),
  [
    param('id').isMongoId().withMessage('Invalid announcement ID'),
    body('title').optional().trim().notEmpty(),
    body('body').optional().trim().notEmpty(),
    body('audience').optional().isIn(Object.values(ANNOUNCEMENT_AUDIENCE)),
    body('targetIds').optional().isArray(),
    body('expiresAt').optional({ nullable: true }).isISO8601(),
    body('pinned').optional().isBoolean(),
  ],
  validate,
  updateAnnouncement
);

router.delete(
  '/:id',
  allowRoles(ROLES.ADMIN),
  [param('id').isMongoId().withMessage('Invalid announcement ID')],
  validate,
  deleteAnnouncement
);

export default router;
