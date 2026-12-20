import { Subject, Department, SubjectAssignment } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ERROR_CODES } from '../utils/constants.js';

export const createSubject = asyncHandler(async (req, res) => {
  const { code, name, departmentId, credits, semester, type } = req.body;

  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const subject = await Subject.create({
    code,
    name,
    departmentId,
    credits,
    semester,
    type,
  });

  const populated = await subject.populate('departmentId', 'code name');

  res.status(201).json({
    success: true,
    data: populated,
  });
});

export const getSubjects = asyncHandler(async (req, res) => {
  const { departmentId, semester, type, search } = req.query;
  const filter = {};

  if (departmentId) filter.departmentId = departmentId;
  if (semester) filter.semester = Number(semester);
  if (type) filter.type = type;
  if (search) {
    filter.$or = [
      { code: { $regex: search, $options: 'i' } },
      { name: { $regex: search, $options: 'i' } },
    ];
  }

  const subjects = await Subject.find(filter)
    .populate('departmentId', 'code name')
    .sort({ code: 1 });

  res.status(200).json({
    success: true,
    data: subjects,
  });
});

export const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id).populate(
    'departmentId',
    'code name'
  );
  if (!subject) {
    throw new AppError('Subject not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: subject,
  });
});

export const updateSubject = asyncHandler(async (req, res) => {
  const { code, name, departmentId, credits, semester, type } = req.body;

  if (departmentId) {
    const department = await Department.findById(departmentId);
    if (!department) {
      throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
    }
  }

  const subject = await Subject.findByIdAndUpdate(
    req.params.id,
    { code, name, departmentId, credits, semester, type },
    { new: true, runValidators: true }
  ).populate('departmentId', 'code name');

  if (!subject) {
    throw new AppError('Subject not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: subject,
  });
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const assignmentCount = await SubjectAssignment.countDocuments({
    subjectId: req.params.id,
  });

  if (assignmentCount > 0) {
    throw new AppError(
      'Cannot delete subject while faculty assignments exist for it',
      409,
      ERROR_CODES.CONFLICT
    );
  }

  const subject = await Subject.findByIdAndDelete(req.params.id);
  if (!subject) {
    throw new AppError('Subject not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    message: 'Subject deleted successfully',
  });
});
