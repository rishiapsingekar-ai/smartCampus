import {
  Attendance,
  SubjectAssignment,
  Student,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ATTENDANCE_EDIT_WINDOW_MS,
  ATTENDANCE_STATUS,
  ERROR_CODES,
  STUDENT_STATUS,
} from '../utils/constants.js';

const withEditWindowInfo = (record) => {
  const obj = record.toObject ? record.toObject() : { ...record };
  const deadline = new Date(
    new Date(obj.sessionDateTime).getTime() + ATTENDANCE_EDIT_WINDOW_MS
  );
  const now = new Date();
  obj.editDeadline = deadline.toISOString();
  obj.isEditable = now.getTime() <= deadline.getTime();
  obj.remainingMs = Math.max(0, deadline.getTime() - now.getTime());
  return obj;
};

/**
 * Faculty marks attendance in bulk for a single subject + class + sessionDateTime + session.
 * Rejects duplicates with 409 DUPLICATE_ATTENDANCE.
 */
export const markAttendance = asyncHandler(async (req, res) => {
  const {
    subjectId,
    classGroup,
    section,
    academicYear,
    sessionDateTime,
    session,
    records,
  } = req.body;

  const normalizedGroup = classGroup.toUpperCase().trim();
  const normalizedSection = section.toUpperCase().trim();
  const normalizedYear = academicYear.trim();

  const parsedDate = new Date(sessionDateTime);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError(
      'sessionDateTime must be a valid ISO-8601 UTC timestamp',
      400,
      ERROR_CODES.VALIDATION
    );
  }

  // Scope guard: faculty must be assigned to this exact subject & class group
  const assignment = await SubjectAssignment.findOne({
    facultyId: req.user.profileId,
    subjectId,
    classGroup: normalizedGroup,
    section: normalizedSection,
    academicYear: normalizedYear,
  });

  if (!assignment) {
    throw new AppError(
      'You are not assigned to mark attendance for this subject and class',
      403,
      ERROR_CODES.FORBIDDEN
    );
  }

  // Validate all students belong to the specified class
  const studentIds = records.map((r) => r.studentId);
  const validStudents = await Student.find({
    _id: { $in: studentIds },
    classGroup: normalizedGroup,
    section: normalizedSection,
    academicYear: normalizedYear,
    status: STUDENT_STATUS.ENROLLED,
  }).select('_id studentId name');

  if (validStudents.length !== new Set(studentIds).size) {
    throw new AppError(
      'One or more students do not belong to the specified active class',
      400,
      ERROR_CODES.VALIDATION
    );
  }

  // Pre-check duplicates for clean UX error response
  const existing = await Attendance.find({
    studentId: { $in: studentIds },
    subjectId,
    classGroup: normalizedGroup,
    section: normalizedSection,
    academicYear: normalizedYear,
    sessionDateTime: parsedDate,
    session,
  }).select('_id studentId');

  if (existing.length > 0) {
    throw new AppError(
      'Duplicate attendance submission detected for this session',
      409,
      ERROR_CODES.DUPLICATE_ATTENDANCE,
      { conflictingRecordIds: existing.map((e) => e._id) }
    );
  }

  const now = new Date();
  const docs = records.map((r) => ({
    studentId: r.studentId,
    subjectId,
    classGroup: normalizedGroup,
    section: normalizedSection,
    academicYear: normalizedYear,
    sessionDateTime: parsedDate,
    session,
    status: r.status,
    markedBy: req.user.profileId,
    markedAt: now,
    editCount: 0,
  }));

  try {
    const inserted = await Attendance.insertMany(docs, { ordered: true });
    res.status(201).json({
      success: true,
      message: `Attendance marked for ${inserted.length} student(s)`,
      data: {
        count: inserted.length,
        sessionDateTime: parsedDate.toISOString(),
        editDeadline: new Date(
          parsedDate.getTime() + ATTENDANCE_EDIT_WINDOW_MS
        ).toISOString(),
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        'Duplicate attendance submission detected for this session',
        409,
        ERROR_CODES.DUPLICATE_ATTENDANCE
      );
    }
    throw err;
  }
});

/**
 * Faculty updates a single attendance record within 48 hours of sessionDateTime.
 * Only the original marking faculty (markedBy) may edit.
 */
export const updateAttendance = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const record = await Attendance.findById(req.params.id);

  if (!record) {
    throw new AppError('Attendance record not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Only the faculty member who originally marked attendance can edit it
  if (record.markedBy.toString() !== req.user.profileId.toString()) {
    throw new AppError(
      'Only the faculty member who marked this attendance can edit it',
      403,
      ERROR_CODES.FORBIDDEN
    );
  }

  // Enforce 48-hour edit window strictly on server time using UTC sessionDateTime
  const now = new Date();
  const deadline = new Date(
    record.sessionDateTime.getTime() + ATTENDANCE_EDIT_WINDOW_MS
  );

  if (now.getTime() > deadline.getTime()) {
    throw new AppError(
      'The 48-hour editing window for this attendance session has closed',
      403,
      ERROR_CODES.ATTENDANCE_EDIT_WINDOW_CLOSED,
      {
        sessionDateTime: record.sessionDateTime.toISOString(),
        editDeadline: deadline.toISOString(),
      }
    );
  }

  record.status = status;
  record.lastEditedAt = now;
  record.editCount += 1;
  await record.save();

  const populated = await Attendance.findById(record._id)
    .populate('studentId', 'studentId name')
    .populate('subjectId', 'code name')
    .populate('markedBy', 'facultyId name');

  res.status(200).json({
    success: true,
    data: withEditWindowInfo(populated),
  });
});

/**
 * Faculty views attendance history for sessions they marked.
 */
export const getFacultyAttendanceHistory = asyncHandler(async (req, res) => {
  const {
    subjectId,
    classGroup,
    section,
    academicYear,
    session,
    status,
    sessionDateFrom,
    sessionDateTo,
  } = req.query;

  const filter = { markedBy: req.user.profileId };

  if (subjectId) filter.subjectId = subjectId;
  if (classGroup) filter.classGroup = classGroup.toUpperCase();
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;
  if (session) filter.session = session;
  if (status) filter.status = status;

  if (sessionDateFrom || sessionDateTo) {
    filter.sessionDateTime = {};
    if (sessionDateFrom) filter.sessionDateTime.$gte = new Date(sessionDateFrom);
    if (sessionDateTo) {
      const end = new Date(sessionDateTo);
      if (sessionDateTo.length === 10) {
        end.setUTCHours(23, 59, 59, 999);
      }
      filter.sessionDateTime.$lte = end;
    }
  }

  const records = await Attendance.find(filter)
    .populate('studentId', 'studentId name')
    .populate('subjectId', 'code name')
    .sort({ sessionDateTime: -1, createdAt: -1 })
    .limit(500);

  res.status(200).json({
    success: true,
    data: records.map(withEditWindowInfo),
  });
});

/**
 * Student views their own overall + subject-wise attendance percentages.
 * Formula: present / (present + absent + late) * 100  (leave excluded)
 */
export const getMyAttendanceSummary = asyncHandler(async (req, res) => {
  const { subjectId, dateFrom, dateTo } = req.query;
  const filter = { studentId: req.user.profileId };

  if (subjectId) filter.subjectId = subjectId;
  if (dateFrom || dateTo) {
    filter.sessionDateTime = {};
    if (dateFrom) filter.sessionDateTime.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      if (dateTo.length === 10) end.setUTCHours(23, 59, 59, 999);
      filter.sessionDateTime.$lte = end;
    }
  }

  const records = await Attendance.find(filter)
    .populate('subjectId', 'code name credits type')
    .sort({ sessionDateTime: -1 });

  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;
  const bySubject = new Map();

  for (const r of records) {
    if (r.status === ATTENDANCE_STATUS.PRESENT) present++;
    else if (r.status === ATTENDANCE_STATUS.ABSENT) absent++;
    else if (r.status === ATTENDANCE_STATUS.LATE) late++;
    else if (r.status === ATTENDANCE_STATUS.LEAVE) leave++;

    const key = r.subjectId?._id?.toString() || 'unknown';
    if (!bySubject.has(key)) {
      bySubject.set(key, {
        subjectId: key,
        code: r.subjectId?.code || 'N/A',
        name: r.subjectId?.name || 'Unknown',
        type: r.subjectId?.type || 'theory',
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
      });
    }
    bySubject.get(key)[r.status]++;
  }

  const denominator = present + absent + late;
  const overallPercentage =
    denominator > 0 ? Number(((present / denominator) * 100).toFixed(1)) : 0;

  const subjectWise = Array.from(bySubject.values()).map((s) => {
    const totalCounted = s.present + s.absent + s.late;
    return {
      ...s,
      totalCounted,
      percentage:
        totalCounted > 0 ? Number(((s.present / totalCounted) * 100).toFixed(1)) : 0,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      overall: {
        present,
        absent,
        late,
        leave,
        totalCounted: denominator,
        percentage: overallPercentage,
      },
      subjectWise,
    },
  });
});

/**
 * Student views their own session-wise attendance details.
 */
export const getMyAttendanceDetail = asyncHandler(async (req, res) => {
  const { subjectId, status, dateFrom, dateTo } = req.query;
  const filter = { studentId: req.user.profileId };

  if (subjectId) filter.subjectId = subjectId;
  if (status) filter.status = status;
  if (dateFrom || dateTo) {
    filter.sessionDateTime = {};
    if (dateFrom) filter.sessionDateTime.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      if (dateTo.length === 10) end.setUTCHours(23, 59, 59, 999);
      filter.sessionDateTime.$lte = end;
    }
  }

  const records = await Attendance.find(filter)
    .populate('subjectId', 'code name')
    .populate('markedBy', 'name facultyId')
    .sort({ sessionDateTime: -1, createdAt: -1 });

  res.status(200).json({
    success: true,
    data: records,
  });
});

/**
 * Admin monitors institution-wide attendance (read-only).
 */
export const getAdminAttendanceReport = asyncHandler(async (req, res) => {
  const {
    subjectId,
    facultyId,
    classGroup,
    section,
    academicYear,
    status,
    dateFrom,
    dateTo,
  } = req.query;

  const filter = {};
  if (subjectId) filter.subjectId = subjectId;
  if (facultyId) filter.markedBy = facultyId;
  if (classGroup) filter.classGroup = classGroup.toUpperCase();
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;
  if (status) filter.status = status;

  if (dateFrom || dateTo) {
    filter.sessionDateTime = {};
    if (dateFrom) filter.sessionDateTime.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      if (dateTo.length === 10) end.setUTCHours(23, 59, 59, 999);
      filter.sessionDateTime.$lte = end;
    }
  }

  const records = await Attendance.find(filter)
    .populate('studentId', 'studentId name classGroup section')
    .populate('subjectId', 'code name')
    .populate('markedBy', 'facultyId name')
    .sort({ sessionDateTime: -1, createdAt: -1 })
    .limit(500);

  const summary = {
    total: records.length,
    present: 0,
    absent: 0,
    late: 0,
    leave: 0,
  };
  for (const r of records) {
    summary[r.status]++;
  }
  const denom = summary.present + summary.absent + summary.late;
  summary.percentage =
    denom > 0 ? Number(((summary.present / denom) * 100).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    data: {
      summary,
      records: records.map(withEditWindowInfo),
    },
  });
});
