import { SubjectAssignment, Faculty, Subject } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ERROR_CODES } from '../utils/constants.js';

export const createAssignment = asyncHandler(async (req, res) => {
  const { facultyId, subjectId, classGroup, section, academicYear } = req.body;

  const [faculty, subject] = await Promise.all([
    Faculty.findById(facultyId),
    Subject.findById(subjectId),
  ]);

  if (!faculty) {
    throw new AppError('Faculty not found', 404, ERROR_CODES.NOT_FOUND);
  }
  if (!subject) {
    throw new AppError('Subject not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Enforce single faculty per (subjectId, classGroup, section, academicYear)
  const conflict = await SubjectAssignment.findOne({
    subjectId,
    classGroup: classGroup.toUpperCase().trim(),
    section: section.toUpperCase().trim(),
    academicYear: academicYear.trim(),
  }).populate('facultyId', 'name facultyId');

  if (conflict) {
    throw new AppError(
      `This subject and class group is already assigned to ${conflict.facultyId?.name || 'another faculty member'}`,
      409,
      ERROR_CODES.CONFLICT
    );
  }

  const assignment = await SubjectAssignment.create({
    facultyId,
    subjectId,
    classGroup: classGroup.toUpperCase().trim(),
    section: section.toUpperCase().trim(),
    academicYear: academicYear.trim(),
  });

  const populated = await SubjectAssignment.findById(assignment._id)
    .populate('facultyId', 'facultyId name email designation')
    .populate({
      path: 'subjectId',
      select: 'code name credits semester type',
      populate: { path: 'departmentId', select: 'code name' },
    });

  res.status(201).json({
    success: true,
    data: populated,
  });
});

export const getAssignments = asyncHandler(async (req, res) => {
  const { facultyId, subjectId, classGroup, section, academicYear } = req.query;
  const filter = {};

  if (facultyId) filter.facultyId = facultyId;
  if (subjectId) filter.subjectId = subjectId;
  if (classGroup) filter.classGroup = classGroup.toUpperCase();
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;

  const assignments = await SubjectAssignment.find(filter)
    .populate('facultyId', 'facultyId name email designation')
    .populate({
      path: 'subjectId',
      select: 'code name credits semester type',
      populate: { path: 'departmentId', select: 'code name' },
    })
    .sort({ academicYear: -1, classGroup: 1, section: 1 });

  res.status(200).json({
    success: true,
    data: assignments,
  });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const deleted = await SubjectAssignment.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Assignment not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    message: 'Subject assignment removed successfully',
  });
});
