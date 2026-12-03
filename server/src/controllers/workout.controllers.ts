import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import WorkoutLog, { type IWorkoutExerciseLog } from "../models/WorkoutLog.js";
import Routine from "../models/Routine.js";
import PersonalRecord from "../models/PersonalRecord.js";
import { resolveAndValidateExercise } from "../services/exercise.service.js";
import {
  computeWorkoutSummary,
  detectAndRecordPRs,
  detectSingleSetPR,
  getPreviousExerciseSets,
} from "../services/pr.service.js";
import { recordWorkoutInStreak } from "../services/streak.service.js";
import {
  getWorkoutAnalytics,
  type AnalyticsRange,
} from "../services/analytics.service.js";
import { evaluateUserStreak } from "../services/streak.service.js";
import { computeAgeFromDOB } from "../models/User.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";
import type { CreateCompletedWorkoutLogInput } from "../schemas/validation.schemas.js";

async function getOwnedWorkoutLog(
  logId: string,
  userId: mongoose.Types.ObjectId
) {
  const log = await WorkoutLog.findById(logId);
  if (!log) {
    throw new AppError(404, "Workout log not found", "WORKOUT_LOG_NOT_FOUND");
  }
  if (!log.userId.equals(userId)) {
    throw new AppError(
      403,
      "You do not have access to this workout log",
      "FORBIDDEN"
    );
  }
  return log;
}

export const getLogs = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const query = (req.validatedQuery ?? {}) as { page?: number; limit?: number };
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const skip = (page - 1) * limit;

  devLog.enter("getLogs", { userId: currentUser._id.toString(), page, limit });

  const [logs, total] = await Promise.all([
    WorkoutLog.find({ userId: currentUser._id })
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    WorkoutLog.countDocuments({ userId: currentUser._id }),
  ]);

  devLog.exit("getLogs", { count: logs.length, total });
  res.status(200).json({
    success: true,
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

export const getWorkoutLogById = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = String(req.params.logId);
  devLog.enter("getWorkoutLogById", {
    logId,
    userId: currentUser._id.toString(),
  });

  const log = await WorkoutLog.findById(logId);
  if (!log) {
    throw new AppError(404, "Workout log not found", "WORKOUT_LOG_NOT_FOUND");
  }

  const isOwner = log.userId.equals(currentUser._id);
  const isPublicPost = log.isPosted && log.visibility === "public";
  const isFollowerPost =
    log.isPosted &&
    log.visibility === "followers" &&
    currentUser.following.some((id) => id.equals(log.userId));

  if (!isOwner && !isPublicPost && !isFollowerPost) {
    throw new AppError(
      403,
      "You do not have access to this workout log",
      "FORBIDDEN"
    );
  }

  devLog.exit("getWorkoutLogById", { logId });
  res.status(200).json({ success: true, log });
});

export const logCompletedWorkout = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const body = req.body as CreateCompletedWorkoutLogInput;
  devLog.enter("logCompletedWorkout", {
    userId: currentUser._id.toString(),
    exercisesCount: body.exercises.length,
  });

  const resolvedExercises: IWorkoutExerciseLog[] = await Promise.all(
    body.exercises.map(async (entry) => {
      const info = await resolveAndValidateExercise(
        entry.exerciseId,
        entry.exerciseModel,
        currentUser._id
      );
      const prevSets = await getPreviousExerciseSets(
        currentUser._id,
        info.exerciseId
      );

      return {
        exerciseId: info.exerciseId,
        exerciseModel: info.exerciseModel,
        exerciseName: info.exerciseName,
        primaryMuscle: info.primaryMuscle,
        category: info.category,
        imageUrl: info.imageUrl,
        images: info.images,
        notes: entry.notes,
        sets: entry.sets.map((s, idx) => ({
          type: s.type,
          weight: s.weight,
          reps: s.reps,
          durationSeconds: s.durationSeconds,
          rpe: s.rpe,
          isCompleted: s.isCompleted,
          ...(prevSets[idx] ? { previous: prevSets[idx] } : {}),
        })),
      };
    })
  );

  const endedAt = body.date ? new Date(body.date) : new Date();
  const startedAt = new Date(endedAt.getTime() - body.duration * 60000);

  const log = new WorkoutLog({
    userId: currentUser._id,
    ...(body.routineId ? { routineId: body.routineId } : {}),
    title: body.title,
    status: "completed",
    duration: body.duration,
    startedAt,
    endedAt,
    date: endedAt,
    notes: body.notes,
    exercises: resolvedExercises,
  });

  const unitSystem = currentUser.preferences?.unitSystem ?? "metric";
  const { prsAchieved, notifications } = await detectAndRecordPRs(
    log,
    unitSystem
  );
  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  if (body.routineId) {
    await Routine.findOneAndUpdate(
      { _id: body.routineId, userId: currentUser._id },
      { $inc: { timesCompleted: 1 } }
    );
  }

  const streak = await recordWorkoutInStreak(currentUser, endedAt);

  devLog.exit("logCompletedWorkout", {
    logId: log._id.toString(),
    prsCount: prsAchieved.length,
    streak: streak.current,
  });
  res.status(201).json({
    success: true,
    log,
    prsAchieved,
    notifications,
    streak,
  });
});

export const startWorkout = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { title, notes } = req.body as { title?: string; notes?: string };
  devLog.enter("startWorkout", { userId: currentUser._id.toString() });

  const log = await WorkoutLog.create({
    userId: currentUser._id,
    title: title || "Gym Workout",
    notes,
    status: "in_progress",
    startedAt: new Date(),
    date: new Date(),
  });

  devLog.exit("startWorkout", { logId: log._id.toString() });
  res.status(201).json({ success: true, log });
});

export const startWorkoutFromRoutine = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const routineId = String(req.params.routineId);
  devLog.enter("startWorkoutFromRoutine", {
    userId: currentUser._id.toString(),
    routineId,
  });

  const routine = await Routine.findById(routineId);
  if (!routine) {
    throw new AppError(404, "Routine not found", "ROUTINE_NOT_FOUND");
  }
  if (!routine.isPublic && !routine.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You do not have access to this routine",
      "FORBIDDEN"
    );
  }

  const exercises: IWorkoutExerciseLog[] = await Promise.all(
    routine.exercises.map(async (rx) => {
      const prevSets = await getPreviousExerciseSets(
        currentUser._id,
        rx.exerciseId
      );
      let category = rx.category;
      let imageUrl = rx.imageUrl;
      let images = rx.images;
      if (!category || !imageUrl || !images || images.length === 0) {
        try {
          const resolved = await resolveAndValidateExercise(
            rx.exerciseId,
            rx.exerciseModel,
            currentUser._id
          );
          category = category ?? resolved.category;
          imageUrl = imageUrl ?? resolved.imageUrl;
          images = images && images.length > 0 ? images : resolved.images;
        } catch {
          // Keep existing stored values if exercise lookup fails
        }
      }

      return {
        exerciseId: rx.exerciseId,
        exerciseModel: rx.exerciseModel,
        exerciseName: rx.exerciseName,
        primaryMuscle: rx.primaryMuscle,
        category: category ?? "isolation",
        imageUrl,
        images: images ?? (imageUrl ? [imageUrl] : []),
        notes: rx.notes,
        sets: rx.targetSets.map((ts, idx) => ({
          type: ts.type,
          weight: ts.suggestedWeight ?? prevSets[idx]?.weight,
          reps: prevSets[idx]?.reps,
          isCompleted: false,
          ...(prevSets[idx] ? { previous: prevSets[idx] } : {}),
        })),
      };
    })
  );

  const log = await WorkoutLog.create({
    userId: currentUser._id,
    routineId: routine._id,
    title: routine.name,
    notes: routine.description,
    status: "in_progress",
    startedAt: new Date(),
    date: new Date(),
    exercises,
  });

  devLog.exit("startWorkoutFromRoutine", { logId: log._id.toString() });
  res.status(201).json({ success: true, log });
});

export const addExerciseToLog = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = String(req.params.logId);
  const body = req.body as {
    exerciseId: string;
    exerciseModel: "Exercise" | "CustomExercise";
    notes?: string;
    sets?: Array<{
      type: "warmup" | "working" | "drop" | "failure";
      weight?: number;
      reps?: number;
      durationSeconds?: number;
      rpe?: number;
      isCompleted: boolean;
    }>;
  };
  devLog.enter("addExerciseToLog", { logId, exerciseId: body.exerciseId });

  const log = await getOwnedWorkoutLog(logId, currentUser._id);
  const info = await resolveAndValidateExercise(
    body.exerciseId,
    body.exerciseModel,
    currentUser._id
  );
  const prevSets = await getPreviousExerciseSets(
    currentUser._id,
    info.exerciseId,
    log._id
  );

  const setsInput = body.sets ?? [{ type: "working" as const, isCompleted: false }];
  log.exercises.push({
    exerciseId: info.exerciseId,
    exerciseModel: info.exerciseModel,
    exerciseName: info.exerciseName,
    primaryMuscle: info.primaryMuscle,
    category: info.category,
    imageUrl: info.imageUrl,
    images: info.images,
    notes: body.notes,
    sets: setsInput.map((s, idx) => ({
      ...s,
      ...(prevSets[idx] ? { previous: prevSets[idx] } : {}),
    })),
  });

  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  devLog.exit("addExerciseToLog", { exercisesCount: log.exercises.length });
  res.status(200).json({ success: true, log });
});

export const addSetToExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { logId, exerciseEntryId } = req.params as Record<string, string>;
  devLog.enter("addSetToExercise", { logId, exerciseEntryId });

  const log = await getOwnedWorkoutLog(logId!, currentUser._id);
  const exerciseEntry = log.exercises.find(
    (e) =>
      e._id?.toString() === exerciseEntryId ||
      e.exerciseId.toString() === exerciseEntryId
  );

  if (!exerciseEntry) {
    throw new AppError(
      404,
      "Exercise not found in this workout log",
      "EXERCISE_NOT_IN_LOG"
    );
  }

  const prevSets = await getPreviousExerciseSets(
    currentUser._id,
    exerciseEntry.exerciseId,
    log._id
  );
  const setIndex = exerciseEntry.sets.length;

  exerciseEntry.sets.push({
    ...req.body,
    ...(prevSets[setIndex] ? { previous: prevSets[setIndex] } : {}),
  });

  const savedSet = exerciseEntry.sets[exerciseEntry.sets.length - 1]!;
  const unitSystem = currentUser.preferences?.unitSystem ?? "metric";
  const setPR = await detectSingleSetPR(log, exerciseEntry, savedSet, unitSystem);

  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  devLog.exit("addSetToExercise", {
    setsCount: exerciseEntry.sets.length,
    isPR: setPR.isPR,
  });
  res.status(200).json({ success: true, log, setPR });
});

export const updateSetInExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { logId, exerciseEntryId, setId } = req.params as Record<
    string,
    string
  >;
  devLog.enter("updateSetInExercise", { logId, exerciseEntryId, setId });

  const log = await getOwnedWorkoutLog(logId!, currentUser._id);
  const exerciseEntry = log.exercises.find(
    (e) =>
      e._id?.toString() === exerciseEntryId ||
      e.exerciseId.toString() === exerciseEntryId
  );

  if (!exerciseEntry) {
    throw new AppError(
      404,
      "Exercise not found in this workout log",
      "EXERCISE_NOT_IN_LOG"
    );
  }

  const targetSet = exerciseEntry.sets.find((s) => s._id?.toString() === setId);
  if (!targetSet) {
    throw new AppError(404, "Set not found", "SET_NOT_FOUND");
  }

  Object.assign(targetSet, req.body);

  const unitSystem = currentUser.preferences?.unitSystem ?? "metric";
  const setPR = await detectSingleSetPR(log, exerciseEntry, targetSet, unitSystem);

  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  devLog.exit("updateSetInExercise", { setId, isPR: setPR.isPR });
  res.status(200).json({ success: true, log, setPR });
});

export const deleteSetFromExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { logId, exerciseEntryId, setId } = req.params as Record<
    string,
    string
  >;
  devLog.enter("deleteSetFromExercise", { logId, exerciseEntryId, setId });

  const log = await getOwnedWorkoutLog(logId!, currentUser._id);
  const exerciseEntry = log.exercises.find(
    (e) =>
      e._id?.toString() === exerciseEntryId ||
      e.exerciseId.toString() === exerciseEntryId
  );

  if (!exerciseEntry) {
    throw new AppError(
      404,
      "Exercise not found in this workout log",
      "EXERCISE_NOT_IN_LOG"
    );
  }

  const originalLen = exerciseEntry.sets.length;
  exerciseEntry.sets = exerciseEntry.sets.filter(
    (s) => s._id?.toString() !== setId
  );
  if (exerciseEntry.sets.length === originalLen) {
    throw new AppError(404, "Set not found", "SET_NOT_FOUND");
  }

  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  devLog.exit("deleteSetFromExercise", { setsCount: exerciseEntry.sets.length });
  res.status(200).json({ success: true, log });
});

export const deleteExerciseFromLog = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { logId, exerciseEntryId } = req.params as Record<string, string>;
  devLog.enter("deleteExerciseFromLog", { logId, exerciseEntryId });

  const log = await getOwnedWorkoutLog(logId!, currentUser._id);
  const originalLen = log.exercises.length;
  log.exercises = log.exercises.filter(
    (e) =>
      e._id?.toString() !== exerciseEntryId &&
      e.exerciseId.toString() !== exerciseEntryId
  );

  if (log.exercises.length === originalLen) {
    throw new AppError(
      404,
      "Exercise not found in this workout log",
      "EXERCISE_NOT_IN_LOG"
    );
  }

  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  devLog.exit("deleteExerciseFromLog", { exercisesCount: log.exercises.length });
  res.status(200).json({ success: true, log });
});

export const finishWorkout = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = String(req.params.logId);
  const { title, duration, notes } = req.body as {
    title?: string;
    duration?: number;
    notes?: string;
  };
  devLog.enter("finishWorkout", { logId, userId: currentUser._id.toString() });

  const log = await getOwnedWorkoutLog(logId, currentUser._id);
  if (log.exercises.length === 0) {
    throw new AppError(
      400,
      "Cannot finish a workout with zero exercises",
      "EMPTY_WORKOUT"
    );
  }

  const endedAt = new Date();
  if (title !== undefined) log.title = title;
  if (notes !== undefined) log.notes = notes;
  log.endedAt = endedAt;
  log.duration =
    duration ??
    Math.max(
      1,
      Math.min(
        360,
        Math.round((endedAt.getTime() - log.startedAt.getTime()) / 60000)
      )
    );
  log.status = "completed";

  const unitSystem = currentUser.preferences?.unitSystem ?? "metric";
  const { prsAchieved, notifications } = await detectAndRecordPRs(
    log,
    unitSystem
  );
  log.summary = computeWorkoutSummary(log.exercises);
  await log.save();

  if (log.routineId) {
    await Routine.findOneAndUpdate(
      { _id: log.routineId, userId: currentUser._id },
      { $inc: { timesCompleted: 1 } }
    );
  }

  const streak = await recordWorkoutInStreak(currentUser, endedAt);

  devLog.exit("finishWorkout", {
    logId,
    prsCount: prsAchieved.length,
    streak: streak.current,
  });
  res.status(200).json({
    success: true,
    log,
    prsAchieved,
    notifications,
    streak,
  });
});

export const deleteWorkoutLog = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = String(req.params.logId);
  devLog.enter("deleteWorkoutLog", { logId, userId: currentUser._id.toString() });

  const log = await getOwnedWorkoutLog(logId, currentUser._id);
  await log.deleteOne();

  devLog.exit("deleteWorkoutLog", { logId });
  res.status(200).json({ success: true, message: "Workout log deleted" });
});

export const getPreviousOfExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const exerciseId = String(req.params.exerciseId);
  devLog.enter("getPreviousOfExercise", {
    userId: currentUser._id.toString(),
    exerciseId,
  });

  const previousSets = await getPreviousExerciseSets(
    currentUser._id,
    new mongoose.Types.ObjectId(exerciseId)
  );

  devLog.exit("getPreviousOfExercise", { count: previousSets.length });
  res.status(200).json({ success: true, previousSets });
});

export const getExercisePR = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const exerciseId = String(req.params.exerciseId);
  devLog.enter("getExercisePR", {
    userId: currentUser._id.toString(),
    exerciseId,
  });

  const record = await PersonalRecord.findOne({
    userId: currentUser._id,
    exerciseId,
  });

  devLog.exit("getExercisePR", { found: Boolean(record) });
  res.status(200).json({ success: true, personalRecord: record });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const query = (req.validatedQuery ?? {}) as { range?: AnalyticsRange };
  const range = query.range ?? "1m";
  devLog.enter("getAnalytics", {
    userId: currentUser._id.toString(),
    range,
  });

  const analytics = await getWorkoutAnalytics(currentUser._id, range);
  devLog.exit("getAnalytics", {
    totalWorkouts: analytics.totals.totalWorkouts,
  });
  res.status(200).json({ success: true, analytics });
});

export const getMyWorkoutSummary = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const query = (req.validatedQuery ?? {}) as { range?: AnalyticsRange };
  const range = query.range ?? "1m";
  devLog.enter("getMyWorkoutSummary", {
    userId: currentUser._id.toString(),
    range,
  });

  const streak = evaluateUserStreak(currentUser);
  const [analytics, recentWorkouts] = await Promise.all([
    getWorkoutAnalytics(currentUser._id, range),
    WorkoutLog.find({ userId: currentUser._id, status: "completed" })
      .sort({ date: -1, createdAt: -1 })
      .limit(5),
  ]);

  devLog.exit("getMyWorkoutSummary", {
    totalWorkouts: analytics.totals.totalWorkouts,
  });

  res.status(200).json({
    success: true,
    user: {
      userName: currentUser.userName,
      name: currentUser.name,
      profilePicture: currentUser.profilePicture,
      age: computeAgeFromDOB(currentUser.dateOfBirth) ?? currentUser.age,
      preferences: {
        unitSystem: currentUser.preferences?.unitSystem ?? "metric",
        weeklyGoalDays: currentUser.preferences?.weeklyGoalDays ?? 4,
      },
    },
    streak: {
      current: streak.current,
      longest: streak.longest,
      weeklyGoalDays: currentUser.preferences?.weeklyGoalDays ?? 4,
      currentWeekWorkouts: streak.currentWeekWorkouts,
      lastWorkoutDate: streak.lastWorkoutDate ?? null,
      isActive: streak.current > 0,
    },
    analytics,
    recentWorkouts,
  });
});
