import { z } from "zod";
import {
  EXERCISE_CATEGORIES,
  GYM_EQUIPMENT,
  MUSCLE_GROUPS,
  TRACKING_TYPES,
} from "../models/Exercise.js";
import { CUSTOM_EQUIPMENT } from "../models/CustomExercise.js";
import {
  SET_TYPES,
  SHARE_STYLES,
  SHARE_VISIBILITIES,
} from "../models/WorkoutLog.js";

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid ObjectId format");

// ---- User Schemas ----
export const updateUserProfileSchema = z
  .object({
    userName: z
      .string()
      .trim()
      .min(3)
      .max(30)
      .regex(/^[a-zA-Z0-9_.-]+$/)
      .optional(),
    name: z.string().trim().min(1).max(80).optional(),
    profilePicture: z.string().url().or(z.literal("")).optional(),
    dateOfBirth: z.coerce.date().optional(),
    age: z.number().int().min(13).max(100).optional(),
    gender: z.enum(["male", "female", "other"]).optional(),
    height: z.number().positive().max(300).optional(),
    weight: z.number().positive().max(500).optional(),
    isBodyMetricsPublic: z.boolean().optional(),
    hasCompletedSetup: z.boolean().optional(),
    preferences: z
      .object({
        unitSystem: z.enum(["metric", "imperial"]).optional(),
        experienceLevel: z
          .enum(["beginner", "intermediate", "advanced"])
          .optional(),
        weeklyGoalDays: z.number().int().min(1).max(7).optional(),
        restTimers: z
          .object({
            compoundSeconds: z.number().int().min(15).max(600).optional(),
            otherSeconds: z.number().int().min(15).max(600).optional(),
          })
          .optional(),
      })
      .optional(),
  })
  .strict();

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;

// ---- Exercise Schemas ----
export const exerciseQuerySchema = z.object({
  muscle: z.enum(MUSCLE_GROUPS).optional(),
  equipment: z.enum(GYM_EQUIPMENT).optional(),
  category: z.enum(EXERCISE_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  includeCustom: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type ExerciseQueryInput = z.infer<typeof exerciseQuerySchema>;

export const createCustomExerciseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  image: z.string().url().optional(),
  targetMuscles: z.array(z.enum(MUSCLE_GROUPS)).min(1),
  equipment: z.array(z.enum(CUSTOM_EQUIPMENT)).min(1),
  trackingType: z.enum(TRACKING_TYPES).default("weight_reps"),
  isPublic: z.boolean().default(false),
});

export type CreateCustomExerciseInput = z.infer<
  typeof createCustomExerciseSchema
>;

export const updateCustomExerciseSchema = createCustomExerciseSchema.partial();

// ---- Workout Log Schemas ----
export const setInputSchema = z.object({
  type: z.enum(SET_TYPES).default("working"),
  weight: z.number().min(0).max(2000).optional(),
  reps: z.number().int().min(0).max(1000).optional(),
  durationSeconds: z.number().min(0).max(86400).optional(),
  rpe: z.number().min(1).max(10).optional(),
  isCompleted: z.boolean().default(true),
});

export const updateSetInputSchema = setInputSchema.partial();

export const workoutExerciseInputSchema = z.object({
  exerciseId: objectIdSchema,
  exerciseModel: z.enum(["Exercise", "CustomExercise"]).default("Exercise"),
  notes: z.string().trim().max(500).optional(),
  sets: z.array(setInputSchema).min(1),
});

export const createCompletedWorkoutLogSchema = z.object({
  title: z.string().trim().min(1).max(120).default("Gym Workout"),
  routineId: objectIdSchema.optional(),
  duration: z.number().min(1).max(360),
  date: z.coerce.date().optional(),
  notes: z.string().trim().max(2000).optional(),
  exercises: z.array(workoutExerciseInputSchema).min(1),
});

export type CreateCompletedWorkoutLogInput = z.infer<
  typeof createCompletedWorkoutLogSchema
>;

export const startWorkoutSchema = z.object({
  title: z.string().trim().min(1).max(120).default("Gym Workout"),
  notes: z.string().trim().max(2000).optional(),
});

export const addExerciseToLogSchema = z.object({
  exerciseId: objectIdSchema,
  exerciseModel: z.enum(["Exercise", "CustomExercise"]).default("Exercise"),
  notes: z.string().trim().max(500).optional(),
  sets: z.array(setInputSchema).optional(),
});

export const finishWorkoutSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  duration: z.number().min(1).max(360).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const shareWorkoutSchema = z.object({
  caption: z.string().trim().max(2000).optional(),
  photo: z.string().url().optional(),
  visibility: z.enum(SHARE_VISIBILITIES).default("public"),
  shareStyle: z.enum(SHARE_STYLES).default("instagram-card"),
});

export type ShareWorkoutInput = z.infer<typeof shareWorkoutSchema>;

// ---- Routine & Split Schemas ----
export const routineTargetSetSchema = z.object({
  type: z.enum(SET_TYPES).default("working"),
  targetReps: z.string().trim().max(30).optional(),
  suggestedWeight: z.number().min(0).max(2000).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const routineExerciseSchema = z.object({
  exerciseId: objectIdSchema,
  exerciseModel: z.enum(["Exercise", "CustomExercise"]).default("Exercise"),
  variation: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(500).optional(),
  targetSets: z.array(routineTargetSetSchema).min(1),
});

export const createRoutineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  exercises: z.array(routineExerciseSchema).min(1),
  isPublic: z.boolean().default(false),
});

export const updateRoutineSchema = createRoutineSchema.partial();

export const createRoutineFromLogSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().default(false),
});

export const createSplitSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().default(false),
  workouts: z
    .array(
      z.object({
        routineId: objectIdSchema.optional(),
        name: z.string().trim().min(1).max(120),
        description: z.string().trim().max(500).optional(),
        isPublic: z.boolean().default(false),
        exercises: z
          .array(
            z.object({
              exerciseId: objectIdSchema,
              exerciseModel: z
                .enum(["Exercise", "CustomExercise"])
                .default("Exercise"),
              variation: z.string().trim().max(80).optional(),
              notes: z.string().trim().max(500).optional(),
              sets: z
                .array(
                  z.object({
                    type: z
                      .enum(["warmup", "working", "drop", "amrap"])
                      .default("working"),
                    targetReps: z.string().trim().max(30).optional(),
                    suggestedWeight: z.number().min(0).max(2000).optional(),
                    notes: z.string().trim().max(300).optional(),
                  })
                )
                .default([]),
            })
          )
          .default([]),
      })
    )
    .default([]),
});

export const updateSplitSchema = createSplitSchema.partial();

// ---- Feed & Comment Schemas ----
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const feedQuerySchema = paginationQuerySchema.extend({
  scope: z.enum(["all", "following"]).default("all"),
});

export const createCommentSchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

export const notificationQuerySchema = paginationQuerySchema.extend({
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export const analyticsQuerySchema = z.object({
  range: z.enum(["1m", "3m", "6m", "1y", "5y"]).default("1m"),
});
