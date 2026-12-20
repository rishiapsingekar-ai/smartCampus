import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(authenticate, allowRoles(ROLES.ADMIN));

router.post(
  '/',
  [
    body('code').trim().notEmpty().withMessage('Department code is required'),
    body('name').trim().notEmpty().withMessage('Department name is required'),
    body('description').optional().trim(),
  ],
  validate,
  createDepartment
);

router.get('/', getDepartments);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid department ID')],
  validate,
  getDepartmentById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid department ID'),
    body('code').optional().trim().notEmpty(),
    body('name').optional().trim().notEmpty(),
    body('description').optional().trim(),
  ],
  validate,
  updateDepartment
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid department ID')],
  validate,
  deleteDepartment
);

export default router;
