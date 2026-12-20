import {
  Student,
  Faculty,
  Department,
  Subject,
  SubjectAssignment,
  Attendance,
  Announcement,
  Feedback,
} from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ANNOUNCEMENT_AUDIENCE,
  ATTENDANCE_STATUS,
  FEEDBACK_STATUS,
  ROLES,
  STUDENT_STATUS,
  USER_STATUS,
} from '../utils/constants.js';

const getScopedAnnouncementQuery = (user) => {
  const now = new Date();
  const notExpired = {
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  };

  if (user.role === ROLES.ADMIN) {
    return notExpired;
  }

  const orConditions = [{ audience: ANNOUNCEMENT_AUDIENCE.ALL }];

  if (user.profile?.departmentId) {
    const deptId = user.profile.departmentId._id
      ? user.profile.departmentId._id.toString()
      : user.profile.departmentId.toString();
    orConditions.push({
      audience: ANNOUNCEMENT_AUDIENCE.DEPARTMENT,
      targetIds: deptId,
    });
  }

  if (user.role === ROLES.STUDENT && user.profile) {
    const classKey = `${user.profile.classGroup}-${user.profile.section}`;
    orConditions.push({
      audience: ANNOUNCEMENT_AUDIENCE.CLASS_GROUP,
      targetIds: { $in: [user.profile.classGroup, classKey] },
    });
  }

  return {
    $and: [notExpired, { $or: orConditions }],
  };
};

export const getDashboardStats = asyncHandler(async (req, res) => {
  const { user } = req;

  if (user.role === ROLES.ADMIN) {
    const [
      totalStudents,
      totalFaculty,
      totalDepartments,
      totalSubjects,
      pendingFeedback,
      totalAssignments,
      totalAttendanceRecords,
      presentAttendanceRecords,
      recentAnnouncements,
    ] = await Promise.all([
      Student.countDocuments({ status: STUDENT_STATUS.ENROLLED }),
      Faculty.countDocuments({ status: USER_STATUS.ACTIVE }),
      Department.countDocuments(),
      Subject.countDocuments(),
      Feedback.countDocuments({ status: FEEDBACK_STATUS.PENDING }),
      SubjectAssignment.countDocuments(),
      Attendance.countDocuments({
        status: { $ne: ATTENDANCE_STATUS.LEAVE },
      }),
      Attendance.countDocuments({ status: ATTENDANCE_STATUS.PRESENT }),
      Announcement.find(getScopedAnnouncementQuery(user))
        .sort({ pinned: -1, createdAt: -1 })
        .limit(5)
        .populate('createdBy', 'name role'),
    ]);

    const overallAttendanceRate =
      totalAttendanceRecords > 0
        ? Number(
            ((presentAttendanceRecords / totalAttendanceRecords) * 100).toFixed(1)
          )
        : 0;

    return res.status(200).json({
      success: true,
      data: {
        role: ROLES.ADMIN,
        metrics: {
          totalStudents,
          totalFaculty,
          totalDepartments,
          totalSubjects,
          pendingFeedback,
          totalAssignments,
          overallAttendanceRate,
        },
        recentAnnouncements,
      },
    });
  }

  if (user.role === ROLES.FACULTY) {
    const facultyId = user.profileId;
    const assignments = await SubjectAssignment.find({ facultyId }).populate(
      'subjectId',
      'code name credits type semester'
    );

    const uniqueClasses = new Map();
    for (const a of assignments) {
      const key = `${a.classGroup}|${a.section}|${a.academicYear}`;
      if (!uniqueClasses.has(key)) {
        uniqueClasses.set(key, {
          classGroup: a.classGroup,
          section: a.section,
          academicYear: a.academicYear,
        });
      }
    }

    const classConditions = Array.from(uniqueClasses.values());
    const [assignedStudentsCount, sessionsMarked, recentAnnouncements] =
      await Promise.all([
        classConditions.length > 0
          ? Student.countDocuments({
              status: STUDENT_STATUS.ENROLLED,
              $or: classConditions,
            })
          : 0,
        Attendance.countDocuments({ markedBy: facultyId }),
        Announcement.find(getScopedAnnouncementQuery(user))
          .sort({ pinned: -1, createdAt: -1 })
          .limit(5)
          .populate('createdBy', 'name role'),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        role: ROLES.FACULTY,
        metrics: {
          assignedSubjects: assignments.length,
          assignedClasses: uniqueClasses.size,
          assignedStudents: assignedStudentsCount,
          attendanceRecordsMarked: sessionsMarked,
        },
        assignments,
        recentAnnouncements,
      },
    });
  }

  // Student dashboard
  const studentId = user.profileId;
  const [records, recentAnnouncements] = await Promise.all([
    Attendance.find({ studentId }).populate('subjectId', 'code name'),
    Announcement.find(getScopedAnnouncementQuery(user))
      .sort({ pinned: -1, createdAt: -1 })
      .limit(5)
      .populate('createdBy', 'name role'),
  ]);

  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;
  const bySubjectMap = new Map();

  for (const r of records) {
    if (r.status === ATTENDANCE_STATUS.PRESENT) present++;
    else if (r.status === ATTENDANCE_STATUS.ABSENT) absent++;
    else if (r.status === ATTENDANCE_STATUS.LATE) late++;
    else if (r.status === ATTENDANCE_STATUS.LEAVE) leave++;

    const subjId = r.subjectId?._id?.toString() || 'unknown';
    if (!bySubjectMap.has(subjId)) {
      bySubjectMap.set(subjId, {
        subjectId: subjId,
        code: r.subjectId?.code || 'N/A',
        name: r.subjectId?.name || 'Unknown',
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
      });
    }
    const bucket = bySubjectMap.get(subjId);
    bucket[r.status]++;
  }

  const denominator = present + absent + late;
  const overallPercentage =
    denominator > 0 ? Number(((present / denominator) * 100).toFixed(1)) : 0;

  const subjectSummary = Array.from(bySubjectMap.values()).map((s) => {
    const denom = s.present + s.absent + s.late;
    return {
      ...s,
      totalCounted: denom,
      percentage: denom > 0 ? Number(((s.present / denom) * 100).toFixed(1)) : 0,
    };
  });

  return res.status(200).json({
    success: true,
    data: {
      role: ROLES.STUDENT,
      metrics: {
        overallPercentage,
        present,
        absent,
        late,
        leave,
        totalClasses: denominator,
        subjectsTracked: subjectSummary.length,
      },
      subjectSummary,
      recentAnnouncements,
    },
  });
});
