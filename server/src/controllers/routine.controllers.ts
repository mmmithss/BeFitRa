import asyncHandler from "express-async-handler";
import Routine from "../models/Routine.js";
import WorkoutLog from "../models/WorkoutLog.js";
import User from "../models/User.js";
import { resolveAndValidateExercise } from "../services/exercise.service.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";

export const getRoutines = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  devLog.enter("getRoutines", { userId: currentUser._id.toString() });

  const routines = await Routine.find({ userId: currentUser._id }).sort({
    createdAt: -1,
  });

  devLog.exit("getRoutines", { count: routines.length });
  res.status(200).json({ success: true, routines });
});

export const getRoutineById = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const routineId = req.params.id!;
  devLog.enter("getRoutineById", {
    routineId,
    userId: currentUser._id.toString(),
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

  devLog.exit("getRoutineById", { routineId });
  res.status(200).json({ success: true, routine });
});

export const createRoutine = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const body = req.body as {
    name: string;
    description?: string;
    isPublic: boolean;
    exercises: Array<{
      exerciseId: string;
      exerciseModel: "Exercise" | "CustomExercise";
      variation?: string;
      notes?: string;
      targetSets: Array<{
        type: "warmup" | "working" | "drop" | "failure";
        targetReps?: string;
        suggestedWeight?: number;
        notes?: string;
      }>;
    }>;
  };
  devLog.enter("createRoutine", {
    userId: currentUser._id.toString(),
    name: body.name,
  });

  const musclesSet = new Set<string>();
  const resolvedExercises = await Promise.all(
    body.exercises.map(async (ex) => {
      const info = await resolveAndValidateExercise(
        ex.exerciseId,
        ex.exerciseModel,
        currentUser._id
      );
      if (info.primaryMuscle) musclesSet.add(info.primaryMuscle);
      return {
        exerciseId: info.exerciseId,
        exerciseModel: info.exerciseModel,
        exerciseName: info.exerciseName,
        primaryMuscle: info.primaryMuscle,
        category: info.category,
        imageUrl: info.imageUrl,
        images: info.images,
        variation: ex.variation,
        notes: ex.notes,
        targetSets: ex.targetSets,
      };
    })
  );

  const routine = await Routine.create({
    userId: currentUser._id,
    name: body.name,
    description: body.description,
    targetMuscles: Array.from(musclesSet),
    exercises: resolvedExercises,
    isPublic: body.isPublic,
  });

  await User.findByIdAndUpdate(currentUser._id, {
    $addToSet: { routines: routine._id },
  });

  devLog.exit("createRoutine", { routineId: routine._id.toString() });
  res.status(201).json({ success: true, routine });
});

export const createRoutineFromLog = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = req.params.logId!;
  const body = req.body as {
    name?: string;
    description?: string;
    isPublic?: boolean;
  };
  devLog.enter("createRoutineFromLog", {
    logId,
    userId: currentUser._id.toString(),
  });

  const log = await WorkoutLog.findById(logId);
  if (!log) {
    throw new AppError(404, "Workout log not found", "WORKOUT_LOG_NOT_FOUND");
  }
  if (!log.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only save your own workout logs as routines",
      "FORBIDDEN"
    );
  }
  if (log.exercises.length === 0) {
    throw new AppError(
      400,
      "Cannot create a routine from an empty workout log",
      "EMPTY_WORKOUT"
    );
  }

  const musclesSet = new Set<string>();
  const routineExercises = log.exercises.map((ex) => {
    if (ex.primaryMuscle) musclesSet.add(ex.primaryMuscle);
    return {
      exerciseId: ex.exerciseId,
      exerciseModel: ex.exerciseModel,
      exerciseName: ex.exerciseName,
      primaryMuscle: ex.primaryMuscle,
      category: ex.category,
      imageUrl: ex.imageUrl,
      images: ex.images,
      notes: ex.notes,
      targetSets: ex.sets.map((s) => ({
        type: s.type,
        ...(s.reps !== undefined ? { targetReps: String(s.reps) } : {}),
        ...(s.weight !== undefined ? { suggestedWeight: s.weight } : {}),
      })),
    };
  });

  const routine = await Routine.create({
    userId: currentUser._id,
    name: body.name || log.title || "Saved Routine",
    description: body.description ?? log.notes,
    targetMuscles: Array.from(musclesSet),
    exercises: routineExercises,
    sourceLogId: log._id,
    isPublic: body.isPublic ?? false,
  });

  await User.findByIdAndUpdate(currentUser._id, {
    $addToSet: { routines: routine._id },
  });

  devLog.exit("createRoutineFromLog", { routineId: routine._id.toString() });
  res.status(201).json({ success: true, routine });
});

export const updateRoutine = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const routineId = req.params.id!;
  devLog.enter("updateRoutine", {
    routineId,
    userId: currentUser._id.toString(),
  });

  const routine = await Routine.findById(routineId);
  if (!routine) {
    throw new AppError(404, "Routine not found", "ROUTINE_NOT_FOUND");
  }
  if (!routine.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only update your own routines",
      "FORBIDDEN"
    );
  }

  const body = req.body as {
    name?: string;
    description?: string;
    isPublic?: boolean;
    exercises?: Array<{
      exerciseId: string;
      exerciseModel: "Exercise" | "CustomExercise";
      variation?: string;
      notes?: string;
      targetSets: Array<{
        type: "warmup" | "working" | "drop" | "failure";
        targetReps?: string;
        suggestedWeight?: number;
        notes?: string;
      }>;
    }>;
  };

  if (body.name !== undefined) routine.name = body.name;
  if (body.description !== undefined) routine.description = body.description;
  if (body.isPublic !== undefined) routine.isPublic = body.isPublic;

  if (body.exercises !== undefined) {
    const musclesSet = new Set<string>();
    routine.exercises = await Promise.all(
      body.exercises.map(async (ex) => {
        const info = await resolveAndValidateExercise(
          ex.exerciseId,
          ex.exerciseModel,
          currentUser._id
        );
        if (info.primaryMuscle) musclesSet.add(info.primaryMuscle);
        return {
          exerciseId: info.exerciseId,
          exerciseModel: info.exerciseModel,
          exerciseName: info.exerciseName,
          primaryMuscle: info.primaryMuscle,
          category: info.category,
          imageUrl: info.imageUrl,
          images: info.images,
          variation: ex.variation,
          notes: ex.notes,
          targetSets: ex.targetSets,
        };
      })
    );
    routine.targetMuscles = Array.from(musclesSet);
  }

  await routine.save();

  devLog.exit("updateRoutine", { routineId });
  res.status(200).json({ success: true, routine });
});

export const deleteRoutine = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const routineId = req.params.id!;
  devLog.enter("deleteRoutine", {
    routineId,
    userId: currentUser._id.toString(),
  });

  const routine = await Routine.findById(routineId);
  if (!routine) {
    throw new AppError(404, "Routine not found", "ROUTINE_NOT_FOUND");
  }
  if (!routine.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only delete your own routines",
      "FORBIDDEN"
    );
  }

  await routine.deleteOne();
  await User.findByIdAndUpdate(currentUser._id, {
    $pull: { routines: routine._id },
  });

  devLog.exit("deleteRoutine", { routineId });
  res.status(200).json({ success: true, message: "Routine deleted" });
});
