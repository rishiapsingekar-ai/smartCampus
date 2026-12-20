export const ROLES = {
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student',
};

export const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

export const STUDENT_STATUS = {
  ENROLLED: 'enrolled',
  GRADUATED: 'graduated',
  WITHDRAWN: 'withdrawn',
};

export const SUBJECT_TYPES = {
  THEORY: 'theory',
  LAB: 'lab',
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  LEAVE: 'leave',
};

export const SESSIONS = {
  FN: 'FN',
  AN: 'AN',
};

export const ANNOUNCEMENT_AUDIENCE = {
  ALL: 'all',
  DEPARTMENT: 'department',
  CLASS_GROUP: 'classGroup',
};

export const FEEDBACK_STATUS = {
  PENDING: 'pending',
  REVIEWED: 'reviewed',
  RESPONDED: 'responded',
};

export const FEEDBACK_CATEGORIES = [
  'Academics',
  'Faculty',
  'Infrastructure',
  'Administration',
  'Library',
  'Hostel / Campus',
  'Other',
];

export const ATTENDANCE_EDIT_WINDOW_HOURS = 48;
export const ATTENDANCE_EDIT_WINDOW_MS = ATTENDANCE_EDIT_WINDOW_HOURS * 60 * 60 * 1000;

export const ERROR_CODES = {
  UNAUTHORIZED: 'ERR_UNAUTHORIZED',
  FORBIDDEN: 'ERR_FORBIDDEN',
  VALIDATION: 'ERR_VALIDATION',
  NOT_FOUND: 'ERR_NOT_FOUND',
  CONFLICT: 'ERR_CONFLICT',
  DUPLICATE_ATTENDANCE: 'DUPLICATE_ATTENDANCE',
  ATTENDANCE_EDIT_WINDOW_CLOSED: 'ATTENDANCE_EDIT_WINDOW_CLOSED',
  RATE_LIMITED: 'ERR_RATE_LIMITED',
  INTERNAL: 'ERR_INTERNAL',
};
