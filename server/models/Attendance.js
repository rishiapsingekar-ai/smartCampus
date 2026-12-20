import mongoose from 'mongoose';
import { ATTENDANCE_STATUS, SESSIONS } from '../utils/constants.js';

const attendanceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required'],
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
    // Proper UTC timestamp representing the actual attendance session
    sessionDateTime: {
      type: Date,
      required: [true, 'Session date and time is required'],
    },
    session: {
      type: String,
      enum: Object.values(SESSIONS),
      required: [true, 'Session (FN/AN) is required'],
    },
    status: {
      type: String,
      enum: Object.values(ATTENDANCE_STATUS),
      required: [true, 'Attendance status is required'],
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: [true, 'Marking faculty is required'],
    },
    markedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    lastEditedAt: {
      type: Date,
      default: null,
    },
    editCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate attendance records for the same student, subject, class, session timestamp & session slot
attendanceSchema.index(
  {
    studentId: 1,
    subjectId: 1,
    classGroup: 1,
    section: 1,
    academicYear: 1,
    sessionDateTime: 1,
    session: 1,
  },
  { unique: true }
);

attendanceSchema.index({ markedBy: 1, sessionDateTime: -1 });
attendanceSchema.index({ studentId: 1, sessionDateTime: -1 });
attendanceSchema.index({ classGroup: 1, section: 1, academicYear: 1, sessionDateTime: -1 });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;
