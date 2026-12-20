import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createAssignment,
  getAssignments,
  deleteAssignment,
} from '../controllers/subjectAssignmentController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(authenticate, allowRoles(ROLES.ADMIN));

router.post(
  '/',
  [
    body('facultyId').isMongoId().withMessage('Valid faculty is required'),
    body('subjectId').isMongoId().withMessage('Valid subject is required'),
    body('classGroup').trim().notEmpty().withMessage('Class group is required'),
    body('section').trim().notEmpty().withMessage('Section is required'),
    body('academicYear')
      .trim()
      .notEmpty()
      .withMessage('Academic year is required'),
  ],
  validate,
  createAssignment
);

router.get('/', getAssignments);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid assignment ID')],
  validate,
  deleteAssignment
);

export default router;
