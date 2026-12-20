import { User, Student, Department } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runWithTransaction } from '../utils/transactions.js';
import {
  ERROR_CODES,
  ROLES,
  STUDENT_STATUS,
  USER_STATUS,
} from '../utils/constants.js';

export const createStudent = asyncHandler(async (req, res) => {
  const {
    studentId,
    name,
    email,
    password,
    phone,
    departmentId,
    classGroup,
    section,
    academicYear,
    batch,
  } = req.body;

  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const passwordHash = await User.hashPassword(password);
  let createdUserId = null;

  const student = await runWithTransaction(
    async (session) => {
      const opts = session ? { session } : {};
      const [user] = await User.create(
        [
          {
            name,
            email: email.toLowerCase().trim(),
            passwordHash,
            role: ROLES.STUDENT,
            status: USER_STATUS.ACTIVE,
          },
        ],
        opts
      );
      createdUserId = user._id;

      const [newStudent] = await Student.create(
        [
          {
            userId: user._id,
            studentId,
            name,
            email: email.toLowerCase().trim(),
            phone: phone || '',
            departmentId,
            classGroup,
            section,
            academicYear,
            batch,
            status: STUDENT_STATUS.ENROLLED,
          },
        ],
        opts
      );

      return newStudent;
    },
    async () => {
      if (createdUserId) {
        await User.findByIdAndDelete(createdUserId);
      }
    }
  );

  const populated = await Student.findById(student._id).populate(
    'departmentId',
    'code name'
  );

  res.status(201).json({
    success: true,
    data: populated,
  });
});

export const getStudents = asyncHandler(async (req, res) => {
  const { departmentId, classGroup, section, academicYear, batch, status, search } =
    req.query;
  const filter = {};

  if (departmentId) filter.departmentId = departmentId;
  if (classGroup) filter.classGroup = classGroup.toUpperCase();
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;
  if (batch) filter.batch = batch;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { studentId: { $regex: search, $options: 'i' } },
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const students = await Student.find(filter)
    .populate('departmentId', 'code name')
    .sort({ studentId: 1 });

  res.status(200).json({
    success: true,
    data: students,
  });
});

export const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).populate(
    'departmentId',
    'code name'
  );
  if (!student) {
    throw new AppError('Student not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: student,
  });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const {
    studentId,
    name,
    email,
    phone,
    departmentId,
    classGroup,
    section,
    academicYear,
    batch,
    status,
  } = req.body;

  const existing = await Student.findById(req.params.id);
  if (!existing) {
    throw new AppError('Student not found', 404, ERROR_CODES.NOT_FOUND);
  }

  if (departmentId) {
    const department = await Department.findById(departmentId);
    if (!department) {
      throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
    }
  }

  const updateFields = {};
  if (studentId !== undefined) updateFields.studentId = studentId;
  if (name !== undefined) updateFields.name = name;
  if (email !== undefined) updateFields.email = email.toLowerCase().trim();
  if (phone !== undefined) updateFields.phone = phone;
  if (departmentId !== undefined) updateFields.departmentId = departmentId;
  if (classGroup !== undefined) updateFields.classGroup = classGroup;
  if (section !== undefined) updateFields.section = section;
  if (academicYear !== undefined) updateFields.academicYear = academicYear;
  if (batch !== undefined) updateFields.batch = batch;
  if (status !== undefined) updateFields.status = status;

  const updated = await runWithTransaction(async (session) => {
    const opts = session ? { session, new: true, runValidators: true } : { new: true, runValidators: true };
    const student = await Student.findByIdAndUpdate(req.params.id, updateFields, opts);

    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (email !== undefined) userUpdate.email = email.toLowerCase().trim();
    if (status !== undefined) {
      userUpdate.status =
        status === STUDENT_STATUS.ENROLLED
          ? USER_STATUS.ACTIVE
          : USER_STATUS.INACTIVE;
    }

    if (Object.keys(userUpdate).length > 0) {
      await User.findByIdAndUpdate(existing.userId, userUpdate, session ? { session } : {});
    }

    return student;
  });

  const populated = await Student.findById(updated._id).populate(
    'departmentId',
    'code name'
  );

  res.status(200).json({
    success: true,
    data: populated,
  });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const existing = await Student.findById(req.params.id);
  if (!existing) {
    throw new AppError('Student not found', 404, ERROR_CODES.NOT_FOUND);
  }

  await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};
    await Student.findByIdAndUpdate(
      existing._id,
      { status: STUDENT_STATUS.WITHDRAWN },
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
    message: 'Student deactivated (withdrawn) successfully',
  });
});
