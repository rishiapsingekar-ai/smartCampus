import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createFaculty,
  getFaculty,
  getFacultyById,
  updateFaculty,
  deleteFaculty,
  getMySubjects,
  getMyClasses,
  getClassStudents,
} from '../controllers/facultyController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ROLES, USER_STATUS } from '../utils/constants.js';

// Admin routes mounted at /api/admin/faculty
export const adminFacultyRouter = Router();
adminFacultyRouter.use(authenticate, allowRoles(ROLES.ADMIN));

adminFacultyRouter.post(
  '/',
  [
    body('facultyId').trim().notEmpty().withMessage('Faculty ID is required'),
    body('name').trim().notEmpty().withMessage('Faculty name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('phone').optional().trim(),
    body('departmentId').isMongoId().withMessage('Valid department is required'),
    body('designation').optional().trim(),
  ],
  validate,
  createFaculty
);

adminFacultyRouter.get('/', getFaculty);

adminFacultyRouter.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid faculty ID')],
  validate,
  getFacultyById
);

adminFacultyRouter.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid faculty ID'),
    body('facultyId').optional().trim().notEmpty(),
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('phone').optional().trim(),
    body('departmentId').optional().isMongoId(),
    body('designation').optional().trim(),
    body('status').optional().isIn(Object.values(USER_STATUS)),
  ],
  validate,
  updateFaculty
);

adminFacultyRouter.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid faculty ID')],
  validate,
  deleteFaculty
);

// Faculty self-scoped routes mounted at /api/faculty
export const facultySelfRouter = Router();
facultySelfRouter.use(authenticate, allowRoles(ROLES.FACULTY));

facultySelfRouter.get('/my-subjects', getMySubjects);
facultySelfRouter.get('/my-classes', getMyClasses);
facultySelfRouter.get('/class-students', getClassStudents);

export default adminFacultyRouter;
