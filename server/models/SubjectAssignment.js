import mongoose from 'mongoose';

const subjectAssignmentSchema = new mongoose.Schema(
  {
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: [true, 'Faculty is required'],
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    classGroup: {
      type: String,
      required: [true, 'Class group is required'],
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      uppercase: true,
      trim: true,
      maxlength: 10,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
      maxlength: 20,
    },
  },
  {
    timestamps: true,
  }
);

// MVP rule: one assigned faculty member per (subject, classGroup, section, academicYear)
subjectAssignmentSchema.index(
  { subjectId: 1, classGroup: 1, section: 1, academicYear: 1 },
  { unique: true }
);

// Fast lookup of a faculty member's assigned subjects/classes
subjectAssignmentSchema.index({
  facultyId: 1,
  subjectId: 1,
  classGroup: 1,
  section: 1,
  academicYear: 1,
});

export const SubjectAssignment = mongoose.model(
  'SubjectAssignment',
  subjectAssignmentSchema
);
export default SubjectAssignment;
