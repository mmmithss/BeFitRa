import asyncHandler from "express-async-handler";
import { getAuth } from "@clerk/express";
import WorkoutLog from "../models/WorkoutLog";

export const getLogs = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);

  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  userId = user._id;
  const logs = await WorkoutLog.find({ userId }).sort({ createdAt: -1 });
  res.status(200).json({ logs });
});

export const getPost = asyncHandler(async (req, res) => {
  const { logId } = req.params;

  const log = await WorkoutLog.findById(logId);
  if (!log) {
    return res.status(404).json({ message: "Log not found" });
  }
  res.status(200).json({ log });
});

//todo : get previous of set
export const getPreviousOfSet = asyncHandler(async (req, res) => {
  const { logId, exerciseId, setId } = req.params;
  const { clerkId } = getAuth(req);

  const user = await User.findOne({ clerkId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  userId = user._id;

  const log = await WorkoutLog.findOne({
    userId,
    "exercises.exercise": exerciseId,
    _id: { $ne: logId },
  }).sort({ createdAt: -1 });

  if (!log) {
    return res.status(404).json({ message: "Log not found", nullLog: true });
  }

  const exercise = log.exercises.find((e) => e.exercise === exerciseId);
});

export const startWorkout = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
});
