export const ROLES = {
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student',
};

export const ROLE_HOME = {
  admin: '/admin/dashboard',
  faculty: '/faculty/dashboard',
  student: '/student/dashboard',
};

export const ATTENDANCE_STATUS = ['present', 'absent', 'late', 'leave'];

export const SESSIONS = ['FN', 'AN'];

export const SUBJECT_TYPES = ['theory', 'lab'];

export const STUDENT_STATUS = ['enrolled', 'graduated', 'withdrawn'];

export const USER_STATUS = ['active', 'inactive'];

export const ANNOUNCEMENT_AUDIENCE = ['all', 'department', 'classGroup'];

export const FEEDBACK_CATEGORIES = [
  'Academics',
  'Faculty',
  'Infrastructure',
  'Administration',
  'Library',
  'Hostel / Campus',
  'Other',
];

export const FEEDBACK_STATUS = ['pending', 'reviewed', 'responded'];
