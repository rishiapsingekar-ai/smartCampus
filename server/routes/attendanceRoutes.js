import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  markAttendance,
  updateAttendance,
  getFacultyAttendanceHistory,
  getMyAttendanceSummary,
  getMyAttendanceDetail,
  getAdminAttendanceReport,
} from '../controllers/attendanceController.js';
import { authenticate } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { ATTENDANCE_STATUS, ROLES, SESSIONS } from '../utils/constants.js';

const router = Router();

router.use(authenticate);

// Faculty endpoints
router.post(
  '/',
  allowRoles(ROLES.FACULTY),
  [
    body('subjectId').isMongoId().withMessage('Valid subject ID is required'),
    body('classGroup').trim().notEmpty().withMessage('Class group is required'),
    body('section').trim().notEmpty().withMessage('Section is required'),
    body('academicYear')
      .trim()
      .notEmpty()
      .withMessage('Academic year is required'),
    body('sessionDateTime')
      .isISO8601()
      .withMessage('Valid UTC ISO-8601 sessionDateTime is required'),
    body('session')
      .isIn(Object.values(SESSIONS))
      .withMessage('Session must be FN or AN'),
    body('records')
      .isArray({ min: 1 })
      .withMessage('At least one student attendance record is required'),
    body('records.*.studentId')
      .isMongoId()
      .withMessage('Each record must contain a valid studentId'),
    body('records.*.status')
      .isIn(Object.values(ATTENDANCE_STATUS))
      .withMessage('Invalid attendance status'),
  ],
  validate,
  markAttendance
);

router.get(
  '/history',
  allowRoles(ROLES.FACULTY),
  getFacultyAttendanceHistory
);

router.patch(
  '/:id',
  allowRoles(ROLES.FACULTY),
  [
    param('id').isMongoId().withMessage('Invalid attendance record ID'),
    body('status')
      .isIn(Object.values(ATTENDANCE_STATUS))
      .withMessage('Invalid attendance status'),
  ],
  validate,
  updateAttendance
);

// Student endpoints
router.get('/my-attendance', allowRoles(ROLES.STUDENT), getMyAttendanceSummary);
router.get(
  '/my-attendance/detail',
  allowRoles(ROLES.STUDENT),
  getMyAttendanceDetail
);

// Admin monitoring endpoint (read-only)
router.get('/report', allowRoles(ROLES.ADMIN), getAdminAttendanceReport);

export default router;
