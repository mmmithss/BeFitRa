import mongoose, { type Document, type Types } from "mongoose";

export const MUSCLE_GROUPS = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "quads",
  "hamstrings",
  "calves",
  "glutes",
  "abs",
  "forearms",
  "traps",
  "lats",
  "obliques",
  "lumbar",
  "neck",
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const GYM_EQUIPMENT = [
  "barbell",
  "dumbbell",
  "cable",
  "machine",
  "smith_machine",
  "ez_bar",
  "kettlebell",
  "bodyweight",
  "trap_bar",
  "plate_loaded",
] as const;

export type GymEquipment = (typeof GYM_EQUIPMENT)[number];

export const EXERCISE_CATEGORIES = [
  "compound",
  "isolation",
  "cardio",
  "core",
] as const;

export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export const TRACKING_TYPES = [
  "weight_reps",
  "bodyweight_reps",
  "time",
  "distance_time",
] as const;

export type TrackingType = (typeof TRACKING_TYPES)[number];

export interface IExercise {
  sourceId?: string;
  name: string;
  slug: string;
  description: string;
  instructions: string[];
  imageUrl: string;
  images: string[];
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: GymEquipment[];
  category: ExerciseCategory;
  trackingType: TrackingType;
  isGymAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IExerciseDocument extends IExercise, Document {
  _id: Types.ObjectId;
}

const exerciseSchema = new mongoose.Schema<IExerciseDocument>(
  {
    sourceId: {
      type: String,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    instructions: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    primaryMuscle: {
      type: String,
      enum: MUSCLE_GROUPS,
      required: true,
      index: true,
    },
    secondaryMuscles: {
      type: [String],
      enum: MUSCLE_GROUPS,
      default: [],
    },
    equipment: {
      type: [String],
      enum: GYM_EQUIPMENT,
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: EXERCISE_CATEGORIES,
      required: true,
    },
    trackingType: {
      type: String,
      enum: TRACKING_TYPES,
      default: "weight_reps",
    },
    isGymAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

exerciseSchema.index({ name: "text", description: "text" });

const Exercise = mongoose.model<IExerciseDocument>("Exercise", exerciseSchema);
export default Exercise;
