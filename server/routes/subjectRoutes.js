import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
} from '../controllers/subjectController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ROLES, SUBJECT_TYPES } from '../utils/constants.js';

const router = Router();

router.use(authenticate, allowRoles(ROLES.ADMIN));

router.post(
  '/',
  [
    body('code').trim().notEmpty().withMessage('Subject code is required'),
    body('name').trim().notEmpty().withMessage('Subject name is required'),
    body('departmentId').isMongoId().withMessage('Valid department is required'),
    body('credits')
      .isInt({ min: 1, max: 10 })
      .withMessage('Credits must be between 1 and 10'),
    body('semester')
      .optional()
      .isInt({ min: 1, max: 8 })
      .withMessage('Semester must be between 1 and 8'),
    body('type')
      .optional()
      .isIn(Object.values(SUBJECT_TYPES))
      .withMessage('Invalid subject type'),
  ],
  validate,
  createSubject
);

router.get('/', getSubjects);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid subject ID')],
  validate,
  getSubjectById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid subject ID'),
    body('code').optional().trim().notEmpty(),
    body('name').optional().trim().notEmpty(),
    body('departmentId').optional().isMongoId(),
    body('credits').optional().isInt({ min: 1, max: 10 }),
    body('semester').optional().isInt({ min: 1, max: 8 }),
    body('type').optional().isIn(Object.values(SUBJECT_TYPES)),
  ],
  validate,
  updateSubject
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid subject ID')],
  validate,
  deleteSubject
);

export default router;
