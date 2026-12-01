import asyncHandler from "express-async-handler";
import WorkoutSplitTemplate from "../models/WorkoutSplitTemplate.js";
import User from "../models/User.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";

export const getSplits = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  devLog.enter("getSplits", { userId: currentUser._id.toString() });

  const splits = await WorkoutSplitTemplate.find({
    userId: currentUser._id,
  }).sort({ createdAt: -1 });

  devLog.exit("getSplits", { count: splits.length });
  res.status(200).json({ success: true, splits });
});

export const createSplit = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  devLog.enter("createSplit", { userId: currentUser._id.toString() });

  const split = await WorkoutSplitTemplate.create({
    ...req.body,
    userId: currentUser._id,
  });

  await User.findByIdAndUpdate(currentUser._id, {
    $addToSet: { workoutSplits: split._id },
  });

  devLog.exit("createSplit", { splitId: split._id.toString() });
  res.status(201).json({ success: true, split });
});

export const updateSplit = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const splitId = req.params.id!;
  devLog.enter("updateSplit", {
    splitId,
    userId: currentUser._id.toString(),
  });

  const split = await WorkoutSplitTemplate.findById(splitId);
  if (!split) {
    throw new AppError(404, "Workout split not found", "SPLIT_NOT_FOUND");
  }
  if (!split.userId.equals(currentUser._id)) {
    throw new AppError(403, "You can only update your own splits", "FORBIDDEN");
  }

  Object.assign(split, req.body);
  await split.save();

  devLog.exit("updateSplit", { splitId });
  res.status(200).json({ success: true, split });
});

export const deleteSplit = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const splitId = req.params.id!;
  devLog.enter("deleteSplit", {
    splitId,
    userId: currentUser._id.toString(),
  });

  const split = await WorkoutSplitTemplate.findById(splitId);
  if (!split) {
    throw new AppError(404, "Workout split not found", "SPLIT_NOT_FOUND");
  }
  if (!split.userId.equals(currentUser._id)) {
    throw new AppError(403, "You can only delete your own splits", "FORBIDDEN");
  }

  await split.deleteOne();
  await User.findByIdAndUpdate(currentUser._id, {
    $pull: { workoutSplits: split._id },
  });

  devLog.exit("deleteSplit", { splitId });
  res.status(200).json({ success: true, message: "Workout split deleted" });
});
