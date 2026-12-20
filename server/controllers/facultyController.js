import {
  User,
  Faculty,
  Department,
  SubjectAssignment,
  Student,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runWithTransaction } from '../utils/transactions.js';
import {
  ERROR_CODES,
  ROLES,
  STUDENT_STATUS,
  USER_STATUS,
} from '../utils/constants.js';

export const createFaculty = asyncHandler(async (req, res) => {
  const {
    facultyId,
    name,
    email,
    password,
    phone,
    departmentId,
    designation,
  } = req.body;

  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const passwordHash = await User.hashPassword(password);
  let createdUserId = null;

  const faculty = await runWithTransaction(
    async (session) => {
      const opts = session ? { session } : {};
      const [user] = await User.create(
        [
          {
            name,
            email: email.toLowerCase().trim(),
            passwordHash,
            role: ROLES.FACULTY,
            status: USER_STATUS.ACTIVE,
          },
        ],
        opts
      );
      createdUserId = user._id;

      const [newFaculty] = await Faculty.create(
        [
          {
            userId: user._id,
            facultyId,
            name,
            email: email.toLowerCase().trim(),
            phone: phone || '',
            departmentId,
            designation: designation || 'Assistant Professor',
            status: USER_STATUS.ACTIVE,
          },
        ],
        opts
      );

      return newFaculty;
    },
    async () => {
      if (createdUserId) {
        await User.findByIdAndDelete(createdUserId);
      }
    }
  );

  const populated = await Faculty.findById(faculty._id).populate(
    'departmentId',
    'code name'
  );

  res.status(201).json({
    success: true,
    data: populated,
  });
});

export const getFaculty = asyncHandler(async (req, res) => {
  const { departmentId, status, search } = req.query;
  const filter = {};

  if (departmentId) filter.departmentId = departmentId;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { facultyId: { $regex: search, $options: 'i' } },
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const facultyList = await Faculty.find(filter)
    .populate('departmentId', 'code name')
    .sort({ facultyId: 1 });

  res.status(200).json({
    success: true,
    data: facultyList,
  });
});

export const getFacultyById = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id).populate(
    'departmentId',
    'code name'
  );
  if (!faculty) {
    throw new AppError('Faculty not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: faculty,
  });
});

export const updateFaculty = asyncHandler(async (req, res) => {
  const { facultyId, name, email, phone, departmentId, designation, status } =
    req.body;

  const existing = await Faculty.findById(req.params.id);
  if (!existing) {
    throw new AppError('Faculty not found', 404, ERROR_CODES.NOT_FOUND);
  }

  if (departmentId) {
    const department = await Department.findById(departmentId);
    if (!department) {
      throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
    }
  }

  const updateFields = {};
  if (facultyId !== undefined) updateFields.facultyId = facultyId;
  if (name !== undefined) updateFields.name = name;
  if (email !== undefined) updateFields.email = email.toLowerCase().trim();
  if (phone !== undefined) updateFields.phone = phone;
  if (departmentId !== undefined) updateFields.departmentId = departmentId;
  if (designation !== undefined) updateFields.designation = designation;
  if (status !== undefined) updateFields.status = status;

  const updated = await runWithTransaction(async (session) => {
    const opts = session
      ? { session, new: true, runValidators: true }
      : { new: true, runValidators: true };
    const faculty = await Faculty.findByIdAndUpdate(
      req.params.id,
      updateFields,
      opts
    );

    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (email !== undefined) userUpdate.email = email.toLowerCase().trim();
    if (status !== undefined) userUpdate.status = status;

    if (Object.keys(userUpdate).length > 0) {
      await User.findByIdAndUpdate(
        existing.userId,
        userUpdate,
        session ? { session } : {}
      );
    }

    return faculty;
  });

  const populated = await Faculty.findById(updated._id).populate(
    'departmentId',
    'code name'
  );

  res.status(200).json({
    success: true,
    data: populated,
  });
});

export const deleteFaculty = asyncHandler(async (req, res) => {
  const existing = await Faculty.findById(req.params.id);
  if (!existing) {
    throw new AppError('Faculty not found', 404, ERROR_CODES.NOT_FOUND);
  }

  await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};
    await Faculty.findByIdAndUpdate(
      existing._id,
      { status: USER_STATUS.INACTIVE },
      opts
    );
    await User.findByIdAndUpdate(
      existing.userId,
      { status: USER_STATUS.INACTIVE },
      opts
    );
  });

  res.status(200).json({
    success: true,
    message: 'Faculty deactivated successfully',
  });
});

// Faculty self-scoped views
export const getMySubjects = asyncHandler(async (req, res) => {
  const assignments = await SubjectAssignment.find({
    facultyId: req.user.profileId,
  })
    .populate({
      path: 'subjectId',
      populate: { path: 'departmentId', select: 'code name' },
    })
    .sort({ academicYear: -1, classGroup: 1, section: 1 });

  res.status(200).json({
    success: true,
    data: assignments,
  });
});

export const getMyClasses = asyncHandler(async (req, res) => {
  const assignments = await SubjectAssignment.find({
    facultyId: req.user.profileId,
  }).populate('subjectId', 'code name credits type semester');

  const classMap = new Map();
  for (const a of assignments) {
    const key = `${a.classGroup}|${a.section}|${a.academicYear}`;
    if (!classMap.has(key)) {
      classMap.set(key, {
        classGroup: a.classGroup,
        section: a.section,
        academicYear: a.academicYear,
        subjects: [],
        studentCount: 0,
      });
    }
    classMap.get(key).subjects.push({
      assignmentId: a._id,
      subject: a.subjectId,
    });
  }

  const classes = await Promise.all(
    Array.from(classMap.values()).map(async (cls) => {
      const count = await Student.countDocuments({
        classGroup: cls.classGroup,
        section: cls.section,
        academicYear: cls.academicYear,
        status: STUDENT_STATUS.ENROLLED,
      });
      return { ...cls, studentCount: count };
    })
  );

  res.status(200).json({
    success: true,
    data: classes,
  });
});

export const getClassStudents = asyncHandler(async (req, res) => {
  const { classGroup, section, academicYear } = req.query;

  if (!classGroup || !section || !academicYear) {
    throw new AppError(
      'classGroup, section, and academicYear are required',
      400,
      ERROR_CODES.VALIDATION
    );
  }

  const normalizedGroup = classGroup.toUpperCase().trim();
  const normalizedSection = section.toUpperCase().trim();
  const normalizedYear = academicYear.trim();

  // Verify faculty is assigned to this class
  const assignment = await SubjectAssignment.findOne({
    facultyId: req.user.profileId,
    classGroup: normalizedGroup,
    section: normalizedSection,
    academicYear: normalizedYear,
  });

  if (!assignment) {
    throw new AppError(
      'You are not assigned to this class',
      403,
      ERROR_CODES.FORBIDDEN
    );
  }

  const students = await Student.find({
    classGroup: normalizedGroup,
    section: normalizedSection,
    academicYear: normalizedYear,
    status: STUDENT_STATUS.ENROLLED,
  })
    .populate('departmentId', 'code name')
    .sort({ studentId: 1 });

  res.status(200).json({
    success: true,
    data: students,
  });
});
