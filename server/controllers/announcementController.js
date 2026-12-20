import { Announcement } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ANNOUNCEMENT_AUDIENCE,
  ERROR_CODES,
  ROLES,
} from '../utils/constants.js';

const buildScopedFilter = (user) => {
  if (user.role === ROLES.ADMIN) {
    return {};
  }

  const now = new Date();
  const notExpired = {
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  };

  const audienceConditions = [{ audience: ANNOUNCEMENT_AUDIENCE.ALL }];

  if (user.profile?.departmentId) {
    const deptId = user.profile.departmentId._id
      ? user.profile.departmentId._id.toString()
      : user.profile.departmentId.toString();
    audienceConditions.push({
      audience: ANNOUNCEMENT_AUDIENCE.DEPARTMENT,
      targetIds: deptId,
    });
  }

  if (user.role === ROLES.STUDENT && user.profile) {
    const classKey = `${user.profile.classGroup}-${user.profile.section}`;
    audienceConditions.push({
      audience: ANNOUNCEMENT_AUDIENCE.CLASS_GROUP,
      targetIds: { $in: [user.profile.classGroup, classKey] },
    });
  }

  return {
    $and: [notExpired, { $or: audienceConditions }],
  };
};

export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, body, audience, targetIds, expiresAt, pinned } = req.body;

  const announcement = await Announcement.create({
    title,
    body,
    audience: audience || ANNOUNCEMENT_AUDIENCE.ALL,
    targetIds: Array.isArray(targetIds) ? targetIds : [],
    createdBy: req.user.id,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    pinned: Boolean(pinned),
  });

  const populated = await announcement.populate('createdBy', 'name role');

  res.status(201).json({
    success: true,
    data: populated,
  });
});

export const getAnnouncements = asyncHandler(async (req, res) => {
  const filter = buildScopedFilter(req.user);

  const announcements = await Announcement.find(filter)
    .populate('createdBy', 'name role')
    .sort({ pinned: -1, createdAt: -1 });

  res.status(200).json({
    success: true,
    data: announcements,
  });
});

export const updateAnnouncement = asyncHandler(async (req, res) => {
  const { title, body, audience, targetIds, expiresAt, pinned } = req.body;
  const update = {};

  if (title !== undefined) update.title = title;
  if (body !== undefined) update.body = body;
  if (audience !== undefined) update.audience = audience;
  if (targetIds !== undefined) {
    update.targetIds = Array.isArray(targetIds) ? targetIds : [];
  }
  if (expiresAt !== undefined) {
    update.expiresAt = expiresAt ? new Date(expiresAt) : null;
  }
  if (pinned !== undefined) update.pinned = Boolean(pinned);

  const announcement = await Announcement.findByIdAndUpdate(
    req.params.id,
    update,
    { new: true, runValidators: true }
  ).populate('createdBy', 'name role');

  if (!announcement) {
    throw new AppError('Announcement not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: announcement,
  });
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const deleted = await Announcement.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Announcement not found', 404, ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    message: 'Announcement deleted successfully',
  });
});
