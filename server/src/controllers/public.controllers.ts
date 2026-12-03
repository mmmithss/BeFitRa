import asyncHandler from "express-async-handler";
import User, { computeAgeFromDOB } from "../models/User.js";
import WorkoutLog from "../models/WorkoutLog.js";
import { evaluateUserStreak } from "../services/streak.service.js";
import {
  getWorkoutAnalytics,
  type AnalyticsRange,
} from "../services/analytics.service.js";
import { buildShareCardData } from "../services/share.service.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";

export const getPublicUserStreak = asyncHandler(async (req, res) => {
  const userName = String(req.params.userName);
  devLog.enter("getPublicUserStreak", { userName });

  const user = await User.findOne({ userName }).select(
    "userName name profilePicture streak preferences.weeklyGoalDays"
  );
  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  const streak = evaluateUserStreak(user);
  devLog.exit("getPublicUserStreak", { current: streak.current });

  res.status(200).json({
    success: true,
    userName: user.userName,
    name: user.name,
    profilePicture: user.profilePicture,
    streak: {
      current: streak.current,
      longest: streak.longest,
      weeklyGoalDays: user.preferences?.weeklyGoalDays ?? 4,
      currentWeekWorkouts: streak.currentWeekWorkouts,
      lastWorkoutDate: streak.lastWorkoutDate ?? null,
      isActive: streak.current > 0,
    },
  });
});

export const getPublicUserSummary = asyncHandler(async (req, res) => {
  const userName = String(req.params.userName);
  const query = (req.validatedQuery ?? {}) as { range?: AnalyticsRange };
  const range = query.range ?? "1m";
  devLog.enter("getPublicUserSummary", { userName, range });

  const user = await User.findOne({ userName }).select("-__v");
  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  const streak = evaluateUserStreak(user);
  const [analytics, publicPosts] = await Promise.all([
    getWorkoutAnalytics(user._id, range),
    WorkoutLog.find({
      userId: user._id,
      status: "completed",
      isPosted: true,
      visibility: "public",
    })
      .sort({ postedAt: -1, date: -1 })
      .limit(5),
  ]);

  const recentSharedWorkouts = publicPosts.map((post) =>
    buildShareCardData(post, user)
  );

  const computedAge = computeAgeFromDOB(user.dateOfBirth);

  devLog.exit("getPublicUserSummary", {
    userName,
    totalWorkouts: analytics.totals.totalWorkouts,
  });

  res.status(200).json({
    success: true,
    user: {
      userName: user.userName,
      name: user.name,
      profilePicture: user.profilePicture,
      age: computedAge ?? user.age,
      isBodyMetricsPublic: user.isBodyMetricsPublic,
      ...(user.isBodyMetricsPublic
        ? { height: user.height, weight: user.weight }
        : {}),
      preferences: {
        unitSystem: user.preferences?.unitSystem ?? "metric",
        weeklyGoalDays: user.preferences?.weeklyGoalDays ?? 4,
      },
    },
    streak: {
      current: streak.current,
      longest: streak.longest,
      weeklyGoalDays: user.preferences?.weeklyGoalDays ?? 4,
      currentWeekWorkouts: streak.currentWeekWorkouts,
      lastWorkoutDate: streak.lastWorkoutDate ?? null,
      isActive: streak.current > 0,
    },
    analytics,
    recentSharedWorkouts,
  });
});
