import mongoose from 'mongoose';
import { STUDENT_STATUS } from '../utils/constants.js';

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 20,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
      index: true,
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
    batch: {
      type: String,
      required: [true, 'Batch is required'],
      trim: true,
      maxlength: 20,
    },
    status: {
      type: String,
      enum: Object.values(STUDENT_STATUS),
      default: STUDENT_STATUS.ENROLLED,
    },
  },
  {
    timestamps: true,
  }
);

studentSchema.index({ classGroup: 1, section: 1, academicYear: 1 });

export const Student = mongoose.model('Student', studentSchema);
export default Student;
