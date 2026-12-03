import mongoose, { type Document, type Types } from "mongoose";
import { SET_TYPES, type SetType } from "./WorkoutLog.js";

export interface IRoutineTargetSet {
  type: SetType;
  targetReps?: string;
  suggestedWeight?: number;
  notes?: string;
}

export interface IRoutineExercise {
  exerciseId: Types.ObjectId;
  exerciseModel: "Exercise" | "CustomExercise";
  exerciseName: string;
  primaryMuscle?: string;
  category?: "compound" | "isolation" | "cardio" | "core";
  imageUrl?: string;
  images?: string[];
  variation?: string;
  notes?: string;
  targetSets: IRoutineTargetSet[];
}

export interface IRoutine {
  userId: Types.ObjectId;
  name: string;
  description?: string;
  targetMuscles: string[];
  exercises: IRoutineExercise[];
  sourceLogId?: Types.ObjectId;
  isPublic: boolean;
  timesCompleted: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IRoutineDocument extends IRoutine, Document {
  _id: Types.ObjectId;
}

const RoutineTargetSetSchema = new mongoose.Schema<IRoutineTargetSet>(
  {
    type: {
      type: String,
      enum: SET_TYPES,
      default: "working",
    },
    targetReps: {
      type: String,
      trim: true,
    },
    suggestedWeight: {
      type: Number,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const RoutineExerciseSchema = new mongoose.Schema<IRoutineExercise>(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "exercises.exerciseModel",
      required: true,
    },
    exerciseModel: {
      type: String,
      enum: ["Exercise", "CustomExercise"],
      required: true,
      default: "Exercise",
    },
    exerciseName: {
      type: String,
      required: true,
      trim: true,
    },
    primaryMuscle: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      enum: ["compound", "isolation", "cardio", "core"],
      default: "isolation",
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    variation: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    targetSets: {
      type: [RoutineTargetSetSchema],
      default: [],
    },
  },
  { _id: false }
);

const RoutineSchema = new mongoose.Schema<IRoutineDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    targetMuscles: {
      type: [String],
      default: [],
    },
    exercises: {
      type: [RoutineExerciseSchema],
      default: [],
    },
    sourceLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutLog",
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    timesCompleted: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

RoutineSchema.index({ userId: 1, createdAt: -1 });

const Routine = mongoose.model<IRoutineDocument>("Routine", RoutineSchema);
export default Routine;
