import asyncHandler from "express-async-handler";
import { clerkClient, getAuth } from "@clerk/express";
import { nanoid } from "nanoid";
import User, { computeAgeFromDOB, type IUserDocument } from "../models/User.js";
import WorkoutLog from "../models/WorkoutLog.js";
import Notifications from "../models/Notifications.js";
import { evaluateUserStreak } from "../services/streak.service.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";
import type { UpdateUserProfileInput } from "../schemas/validation.schemas.js";

function serializeUserForOwner(
  user: IUserDocument,
  postsCount?: number
): Record<string, unknown> {
  const obj = user.toObject() as unknown as Record<string, unknown>;
  const computedAge = computeAgeFromDOB(user.dateOfBirth);
  const streak = evaluateUserStreak(user);
  return {
    ...obj,
    age: computedAge ?? user.age,
    streak,
    ...(postsCount !== undefined ? { postsCount } : {}),
  };
}

function serializeUserForPublic(
  user: IUserDocument,
  postsCount?: number
): Record<string, unknown> {
  const obj = user.toObject() as unknown as Record<string, unknown>;
  const computedAge = computeAgeFromDOB(user.dateOfBirth);
  const streak = evaluateUserStreak(user);

  // Height, weight, and exact DOB are private unless user opted in
  delete obj.dateOfBirth;
  if (!user.isBodyMetricsPublic) {
    delete obj.height;
    delete obj.weight;
  }

  return {
    ...obj,
    age: computedAge ?? user.age,
    streak,
    ...(postsCount !== undefined ? { postsCount } : {}),
  };
}

export const getUserProfile = asyncHandler(async (req, res) => {
  devLog.enter("getUserProfile", { userName: req.params.userName });
  const { userName } = req.params;
  const user = await User.findOne({ userName }).select("-__v");
  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  const postsCount = await WorkoutLog.countDocuments({
    userId: user._id,
    isPosted: true,
    visibility: "public",
  });

  const auth = getAuth(req);
  const isOwner = Boolean(auth?.userId && auth.userId === user.clerkId);
  const payload = isOwner
    ? serializeUserForOwner(user, postsCount)
    : serializeUserForPublic(user, postsCount);

  devLog.exit("getUserProfile", { userId: user._id.toString(), isOwner });
  res.status(200).json({ success: true, user: payload });
});

export const syncUser = asyncHandler(async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  devLog.enter("syncUser", { clerkId });

  if (!clerkId) {
    throw new AppError(401, "User is not authenticated", "UNAUTHORIZED");
  }

  const existingUser = await User.findOne({ clerkId });
  if (existingUser) {
    const postsCount = await WorkoutLog.countDocuments({
      userId: existingUser._id,
      isPosted: true,
    });
    devLog.exit("syncUser", {
      existing: true,
      userId: existingUser._id.toString(),
    });
    res.status(200).json({
      success: true,
      user: serializeUserForOwner(existingUser, postsCount),
      message: "User already exists",
    });
    return;
  }

  const clerkUser = await clerkClient.users.getUser(clerkId);
  const fullName =
    `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
    clerkUser.username ||
    "BeFitRaa User";
  const primaryEmail = clerkUser.emailAddresses?.[0]?.emailAddress;

  const user = await User.create({
    clerkId,
    userName: clerkUser.username || `fit_${nanoid(8)}`,
    name: fullName,
    ...(primaryEmail ? { email: primaryEmail } : {}),
    profilePicture: clerkUser.imageUrl || "",
  });

  devLog.exit("syncUser", { existing: false, userId: user._id.toString() });
  res.status(201).json({
    success: true,
    user: serializeUserForOwner(user, 0),
    message: "User created successfully",
  });
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const body = req.body as UpdateUserProfileInput;
  devLog.enter("updateUserProfile", { userId: currentUser._id.toString() });

  const updatePayload: Record<string, unknown> = {};
  if (body.userName !== undefined) updatePayload.userName = body.userName;
  if (body.name !== undefined) updatePayload.name = body.name;
  if (body.profilePicture !== undefined) {
    updatePayload.profilePicture = body.profilePicture;
  }
  if (body.dateOfBirth !== undefined) {
    updatePayload.dateOfBirth = body.dateOfBirth;
    const computed = computeAgeFromDOB(body.dateOfBirth);
    if (computed !== undefined) {
      updatePayload.age = computed;
    }
  } else if (body.age !== undefined) {
    updatePayload.age = body.age;
  }
  if (body.gender !== undefined) updatePayload.gender = body.gender;
  if (body.height !== undefined) updatePayload.height = body.height;
  if (body.weight !== undefined) updatePayload.weight = body.weight;
  if (body.isBodyMetricsPublic !== undefined) {
    updatePayload.isBodyMetricsPublic = body.isBodyMetricsPublic;
  }
  if (body.hasCompletedSetup !== undefined) {
    updatePayload.hasCompletedSetup = body.hasCompletedSetup;
  }
  if (body.preferences?.unitSystem !== undefined) {
    updatePayload["preferences.unitSystem"] = body.preferences.unitSystem;
  }
  if (body.preferences?.experienceLevel !== undefined) {
    updatePayload["preferences.experienceLevel"] =
      body.preferences.experienceLevel;
  }
  if (body.preferences?.weeklyGoalDays !== undefined) {
    updatePayload["preferences.weeklyGoalDays"] =
      body.preferences.weeklyGoalDays;
  }
  if (body.preferences?.restTimers?.compoundSeconds !== undefined) {
    updatePayload["preferences.restTimers.compoundSeconds"] =
      body.preferences.restTimers.compoundSeconds;
  }
  if (body.preferences?.restTimers?.otherSeconds !== undefined) {
    updatePayload["preferences.restTimers.otherSeconds"] =
      body.preferences.restTimers.otherSeconds;
  }

  const user = await User.findByIdAndUpdate(
    currentUser._id,
    { $set: updatePayload },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  const postsCount = await WorkoutLog.countDocuments({
    userId: user._id,
    isPosted: true,
  });

  devLog.exit("updateUserProfile", { userId: user._id.toString() });
  res.status(200).json({
    success: true,
    message: "User updated successfully",
    user: serializeUserForOwner(user, postsCount),
  });
});

export const followUser = asyncHandler(async (req, res) => {
  const targetUserId = req.params.targetUserId!;
  const currUser = req.currentUser!;
  devLog.enter("followUser", {
    userId: currUser._id.toString(),
    targetUserId,
  });

  if (currUser._id.toString() === targetUserId) {
    throw new AppError(400, "You cannot follow yourself", "SELF_FOLLOW");
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new AppError(404, "Target user not found", "USER_NOT_FOUND");
  }

  const isFollowing = currUser.following.some(
    (id) => id.toString() === targetUserId
  );

  if (isFollowing) {
    await Promise.all([
      User.findByIdAndUpdate(currUser._id, {
        $pull: { following: targetUser._id },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $pull: { followers: currUser._id },
      }),
    ]);
  } else {
    await Promise.all([
      User.findByIdAndUpdate(currUser._id, {
        $addToSet: { following: targetUser._id },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $addToSet: { followers: currUser._id },
      }),
    ]);

    await Notifications.create({
      from: currUser._id,
      to: targetUser._id,
      type: "follow",
    });
  }

  devLog.exit("followUser", { action: isFollowing ? "unfollow" : "follow" });
  res.status(200).json({
    success: true,
    following: !isFollowing,
    message: isFollowing
      ? "User unfollowed successfully"
      : "User followed successfully",
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = req.currentUser!;
  devLog.enter("getCurrentUser", { userId: user._id.toString() });

  const postsCount = await WorkoutLog.countDocuments({
    userId: user._id,
    isPosted: true,
  });

  devLog.exit("getCurrentUser");
  res.status(200).json({
    success: true,
    user: serializeUserForOwner(user, postsCount),
  });
});

export const getCurrentUserStreak = asyncHandler(async (req, res) => {
  const user = req.currentUser!;
  devLog.enter("getCurrentUserStreak", { userId: user._id.toString() });

  const streak = evaluateUserStreak(user);
  devLog.exit("getCurrentUserStreak", { current: streak.current });

  res.status(200).json({
    success: true,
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
