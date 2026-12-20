import mongoose from 'mongoose';
import { ANNOUNCEMENT_AUDIENCE } from '../utils/constants.js';

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 200,
    },
    body: {
      type: String,
      required: [true, 'Body is required'],
      trim: true,
      maxlength: 5000,
    },
    audience: {
      type: String,
      enum: Object.values(ANNOUNCEMENT_AUDIENCE),
      default: ANNOUNCEMENT_AUDIENCE.ALL,
      required: true,
    },
    // Contains department ObjectId strings or classGroup names (e.g. "CSE-A")
    targetIds: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    pinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

announcementSchema.index({ pinned: -1, createdAt: -1 });
announcementSchema.index({ audience: 1, targetIds: 1 });

export const Announcement = mongoose.model('Announcement', announcementSchema);
export default Announcement;
