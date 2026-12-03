import type { Types } from "mongoose";
import Exercise from "../models/Exercise.js";
import CustomExercise from "../models/CustomExercise.js";
import { AppError } from "../utils/errors.js";
import { devLog } from "../utils/devLogger.js";

export interface ResolvedExerciseInfo {
  exerciseId: Types.ObjectId;
  exerciseModel: "Exercise" | "CustomExercise";
  exerciseName: string;
  primaryMuscle?: string;
  category: "compound" | "isolation" | "cardio" | "core";
  imageUrl?: string;
  images: string[];
}

/**
 * Validates that a referenced catalog Exercise or user CustomExercise exists
 * and is accessible to the acting user.
 */
export async function resolveAndValidateExercise(
  exerciseId: string | Types.ObjectId,
  exerciseModel: "Exercise" | "CustomExercise",
  userId: Types.ObjectId
): Promise<ResolvedExerciseInfo> {
  devLog.enter("resolveAndValidateExercise", {
    exerciseId: exerciseId.toString(),
    exerciseModel,
  });

  if (exerciseModel === "Exercise") {
    const exercise = await Exercise.findById(exerciseId);
    if (!exercise || !exercise.isGymAvailable) {
      throw new AppError(
        404,
        `Gym exercise not found: ${exerciseId.toString()}`,
        "EXERCISE_NOT_FOUND"
      );
    }
    const info: ResolvedExerciseInfo = {
      exerciseId: exercise._id,
      exerciseModel: "Exercise",
      exerciseName: exercise.name,
      primaryMuscle: exercise.primaryMuscle,
      category: exercise.category,
      imageUrl: exercise.imageUrl,
      images:
        exercise.images && exercise.images.length > 0
          ? exercise.images
          : [exercise.imageUrl],
    };
    devLog.exit("resolveAndValidateExercise", { name: info.exerciseName });
    return info;
  }

  const custom = await CustomExercise.findById(exerciseId);
  if (!custom) {
    throw new AppError(
      404,
      `Custom exercise not found: ${exerciseId.toString()}`,
      "CUSTOM_EXERCISE_NOT_FOUND"
    );
  }
  if (!custom.isPublic && !custom.userId.equals(userId)) {
    throw new AppError(
      403,
      "You do not have access to this custom exercise",
      "FORBIDDEN"
    );
  }

  const info: ResolvedExerciseInfo = {
    exerciseId: custom._id,
    exerciseModel: "CustomExercise",
    exerciseName: custom.name,
    primaryMuscle: custom.targetMuscles[0],
    category: "isolation",
    imageUrl: custom.image,
    images: custom.image ? [custom.image] : [],
  };
  devLog.exit("resolveAndValidateExercise", { name: info.exerciseName });
  return info;
}
