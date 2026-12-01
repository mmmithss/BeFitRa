import asyncHandler from "express-async-handler";
import type { FilterQuery } from "mongoose";
import Exercise, { type IExerciseDocument } from "../models/Exercise.js";
import CustomExercise from "../models/CustomExercise.js";
import User from "../models/User.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";
import type {
  CreateCustomExerciseInput,
  ExerciseQueryInput,
} from "../schemas/validation.schemas.js";

export const getExercises = asyncHandler(async (req, res) => {
  const query = (req.validatedQuery ?? {}) as ExerciseQueryInput;
  const {
    muscle,
    equipment,
    category,
    search,
    includeCustom,
    page = 1,
    limit = 50,
  } = query;

  devLog.enter("getExercises", { muscle, equipment, category, search, page });

  const filter: FilterQuery<IExerciseDocument> = { isGymAvailable: true };

  if (muscle) {
    filter.$or = [{ primaryMuscle: muscle }, { secondaryMuscles: muscle }];
  }
  if (equipment) {
    filter.equipment = equipment;
  }
  if (category) {
    filter.category = category;
  }
  if (search) {
    const regex = new RegExp(search, "i");
    const searchCond = [{ name: regex }, { description: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
      delete filter.$or;
    } else {
      filter.$or = searchCond;
    }
  }

  const skip = (page - 1) * limit;
  const [exercises, total] = await Promise.all([
    Exercise.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Exercise.countDocuments(filter),
  ]);

  let customExercises: unknown[] = [];
  if (includeCustom && req.currentUser) {
    const customFilter: Record<string, unknown> = {
      userId: req.currentUser._id,
    };
    if (muscle) customFilter.targetMuscles = muscle;
    if (equipment) customFilter.equipment = equipment;
    if (search) customFilter.name = new RegExp(search, "i");

    customExercises = await CustomExercise.find(customFilter).sort({
      createdAt: -1,
    });
  }

  devLog.exit("getExercises", { count: exercises.length, total });
  res.status(200).json({
    success: true,
    exercises,
    customExercises,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

export const getExerciseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  devLog.enter("getExerciseById", { id });

  const exercise = await Exercise.findById(id);
  if (!exercise) {
    throw new AppError(404, "Exercise not found", "EXERCISE_NOT_FOUND");
  }

  devLog.exit("getExerciseById", { name: exercise.name });
  res.status(200).json({ success: true, exercise });
});

export const getMyCustomExercises = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  devLog.enter("getMyCustomExercises", { userId: currentUser._id.toString() });

  const exercises = await CustomExercise.find({
    userId: currentUser._id,
  }).sort({ createdAt: -1 });

  devLog.exit("getMyCustomExercises", { count: exercises.length });
  res.status(200).json({ success: true, exercises });
});

export const createCustomExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const body = req.body as CreateCustomExerciseInput;
  devLog.enter("createCustomExercise", {
    userId: currentUser._id.toString(),
    name: body.name,
  });

  const exercise = await CustomExercise.create({
    ...body,
    userId: currentUser._id,
  });

  await User.findByIdAndUpdate(currentUser._id, {
    $addToSet: { customExercises: exercise._id },
  });

  devLog.exit("createCustomExercise", { id: exercise._id.toString() });
  res.status(201).json({ success: true, exercise });
});

export const updateCustomExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { id } = req.params;
  devLog.enter("updateCustomExercise", {
    userId: currentUser._id.toString(),
    id,
  });

  const existing = await CustomExercise.findById(id);
  if (!existing) {
    throw new AppError(
      404,
      "Custom exercise not found",
      "CUSTOM_EXERCISE_NOT_FOUND"
    );
  }
  if (!existing.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only modify your own custom exercises",
      "FORBIDDEN"
    );
  }

  const body = req.body as Partial<CreateCustomExerciseInput>;
  const exercise = await CustomExercise.findByIdAndUpdate(
    id,
    { $set: body },
    { new: true, runValidators: true }
  );

  devLog.exit("updateCustomExercise", { id });
  res.status(200).json({ success: true, exercise });
});

export const deleteCustomExercise = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { id } = req.params;
  devLog.enter("deleteCustomExercise", {
    userId: currentUser._id.toString(),
    id,
  });

  const existing = await CustomExercise.findById(id);
  if (!existing) {
    throw new AppError(
      404,
      "Custom exercise not found",
      "CUSTOM_EXERCISE_NOT_FOUND"
    );
  }
  if (!existing.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only delete your own custom exercises",
      "FORBIDDEN"
    );
  }

  await existing.deleteOne();
  await User.findByIdAndUpdate(currentUser._id, {
    $pull: { customExercises: existing._id },
  });

  devLog.exit("deleteCustomExercise", { id });
  res
    .status(200)
    .json({ success: true, message: "Custom exercise deleted successfully" });
});
