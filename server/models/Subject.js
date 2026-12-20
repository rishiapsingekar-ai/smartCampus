import mongoose from 'mongoose';
import { SUBJECT_TYPES } from '../utils/constants.js';

const subjectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 20,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: 150,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
      index: true,
    },
    credits: {
      type: Number,
      required: [true, 'Credits are required'],
      min: 1,
      max: 10,
    },
    semester: {
      type: Number,
      min: 1,
      max: 8,
      default: 1,
    },
    type: {
      type: String,
      enum: Object.values(SUBJECT_TYPES),
      default: SUBJECT_TYPES.THEORY,
    },
  },
  {
    timestamps: true,
  }
);

export const Subject = mongoose.model('Subject', subjectSchema);
export default Subject;
