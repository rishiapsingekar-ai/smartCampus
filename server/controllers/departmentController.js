import { Department, Student, Faculty, Subject } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ERROR_CODES } from '../utils/constants.js';

export const createDepartment = asyncHandler(async (req, res) => {
  const { code, name, description } = req.body;
  const department = await Department.create({ code, name, description });

  res.status(201).json({
    success: true,
    data: department,
  });
});

export const getDepartments = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};

  if (search) {
    filter.$or = [
      { code: { $regex: search, $options: 'i' } },
      { name: { $regex: search, $options: 'i' } },
    ];
  }

  const departments = await Department.find(filter).sort({ name: 1 });

  res.status(200).json({
    success: true,
    data: departments,
  });
});

export const getDepartmentById = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: department,
  });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const { code, name, description } = req.body;
  const department = await Department.findByIdAndUpdate(
    req.params.id,
    { code, name, description },
    { new: true, runValidators: true }
  );

  if (!department) {
    throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: department,
  });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const [studentCount, facultyCount, subjectCount] = await Promise.all([
    Student.countDocuments({ departmentId: id }),
    Faculty.countDocuments({ departmentId: id }),
    Subject.countDocuments({ departmentId: id }),
  ]);

  if (studentCount > 0 || facultyCount > 0 || subjectCount > 0) {
    throw new AppError(
      'Cannot delete department while students, faculty, or subjects are linked to it',
      409,
      ERROR_CODES.CONFLICT
    );
  }

  const department = await Department.findByIdAndDelete(id);
  if (!department) {
    throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    message: 'Department deleted successfully',
  });
});
