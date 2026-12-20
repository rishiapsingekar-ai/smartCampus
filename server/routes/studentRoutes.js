import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
} from '../controllers/studentController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ROLES, STUDENT_STATUS } from '../utils/constants.js';

const router = Router();

router.use(authenticate, allowRoles(ROLES.ADMIN));

router.post(
  '/',
  [
    body('studentId').trim().notEmpty().withMessage('Student ID is required'),
    body('name').trim().notEmpty().withMessage('Student name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('phone').optional().trim(),
    body('departmentId').isMongoId().withMessage('Valid department is required'),
    body('classGroup').trim().notEmpty().withMessage('Class group is required'),
    body('section').trim().notEmpty().withMessage('Section is required'),
    body('academicYear')
      .trim()
      .notEmpty()
      .withMessage('Academic year is required'),
    body('batch').trim().notEmpty().withMessage('Batch is required'),
  ],
  validate,
  createStudent
);

router.get('/', getStudents);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid student ID')],
  validate,
  getStudentById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid student ID'),
    body('studentId').optional().trim().notEmpty(),
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('phone').optional().trim(),
    body('departmentId').optional().isMongoId(),
    body('classGroup').optional().trim().notEmpty(),
    body('section').optional().trim().notEmpty(),
    body('academicYear').optional().trim().notEmpty(),
    body('batch').optional().trim().notEmpty(),
    body('status').optional().isIn(Object.values(STUDENT_STATUS)),
  ],
  validate,
  updateStudent
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid student ID')],
  validate,
  deleteStudent
);

export default router;
