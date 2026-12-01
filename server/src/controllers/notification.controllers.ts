import asyncHandler from "express-async-handler";
import Notifications from "../models/Notifications.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";

export const getNotifications = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const query = (req.validatedQuery ?? {}) as {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  };
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const skip = (page - 1) * limit;

  devLog.enter("getNotifications", {
    userId: currentUser._id.toString(),
    unreadOnly: query.unreadOnly,
  });

  const filter: Record<string, unknown> = { to: currentUser._id };
  if (query.unreadOnly) {
    filter.read = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notifications.find(filter)
      .populate("from", "userName name profilePicture")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notifications.countDocuments(filter),
    Notifications.countDocuments({ to: currentUser._id, read: false }),
  ]);

  devLog.exit("getNotifications", { count: notifications.length, unreadCount });
  res.status(200).json({
    success: true,
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const id = req.params.id!;
  devLog.enter("markNotificationRead", { id, userId: currentUser._id.toString() });

  const notification = await Notifications.findById(id);
  if (!notification) {
    throw new AppError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
  }
  if (!notification.to.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You cannot modify another user's notification",
      "FORBIDDEN"
    );
  }

  notification.read = true;
  await notification.save();

  devLog.exit("markNotificationRead", { id });
  res.status(200).json({ success: true, notification });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  devLog.enter("markAllNotificationsRead", {
    userId: currentUser._id.toString(),
  });

  const result = await Notifications.updateMany(
    { to: currentUser._id, read: false },
    { $set: { read: true } }
  );

  devLog.exit("markAllNotificationsRead", {
    modifiedCount: result.modifiedCount,
  });
  res.status(200).json({
    success: true,
    modifiedCount: result.modifiedCount,
  });
});
