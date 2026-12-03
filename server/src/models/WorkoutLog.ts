import mongoose, { type Document, type Types } from "mongoose";

export const SET_TYPES = ["warmup", "working", "drop", "failure"] as const;
export type SetType = (typeof SET_TYPES)[number];

export const PR_TYPES = [
  "max_weight",
  "estimated_1rm",
  "max_set_volume",
  "max_session_volume",
] as const;
export type PRType = (typeof PR_TYPES)[number];

export const WORKOUT_STATUSES = ["in_progress", "completed"] as const;
export type WorkoutStatus = (typeof WORKOUT_STATUSES)[number];

export const SHARE_VISIBILITIES = ["public", "followers", "private"] as const;
export type ShareVisibility = (typeof SHARE_VISIBILITIES)[number];

export const SHARE_STYLES = [
  "strava-overlay",
  "instagram-card",
  "minimal",
] as const;
export type ShareStyle = (typeof SHARE_STYLES)[number];

export interface IWorkoutSet {
  _id?: Types.ObjectId;
  type: SetType;
  weight?: number;
  reps?: number;
  durationSeconds?: number;
  rpe?: number;
  isCompleted: boolean;
  previous?: {
    weight?: number;
    reps?: number;
  };
  isPR?: boolean;
  prTypes?: PRType[];
}

export interface IWorkoutExerciseLog {
  _id?: Types.ObjectId;
  exerciseId: Types.ObjectId;
  exerciseModel: "Exercise" | "CustomExercise";
  exerciseName: string;
  primaryMuscle?: string;
  category?: "compound" | "isolation" | "cardio" | "core";
  imageUrl?: string;
  images?: string[];
  notes?: string;
  sets: IWorkoutSet[];
}

export interface IWorkoutSummary {
  totalVolume: number;
  totalSets: number;
  workingSets: number;
  totalReps: number;
  musclesWorked: string[];
  prsCount: number;
}

export interface IWorkoutLog {
  userId: Types.ObjectId;
  routineId?: Types.ObjectId;
  title: string;
  status: WorkoutStatus;
  duration: number;
  startedAt: Date;
  endedAt?: Date;
  date: Date;
  notes?: string;
  exercises: IWorkoutExerciseLog[];
  summary: IWorkoutSummary;
  isPosted: boolean;
  postedAt?: Date;
  caption?: string;
  photo?: string;
  visibility: ShareVisibility;
  shareStyle: ShareStyle;
  likes: Types.ObjectId[];
  commentsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWorkoutLogDocument extends IWorkoutLog, Document {
  _id: Types.ObjectId;
}

const SetSchema = new mongoose.Schema<IWorkoutSet>(
  {
    type: {
      type: String,
      enum: SET_TYPES,
      default: "working",
      required: true,
    },
    weight: {
      type: Number,
      min: 0,
    },
    reps: {
      type: Number,
      min: 0,
    },
    durationSeconds: {
      type: Number,
      min: 0,
    },
    rpe: {
      type: Number,
      min: 1,
      max: 10,
    },
    isCompleted: {
      type: Boolean,
      default: true,
    },
    previous: {
      weight: Number,
      reps: Number,
    },
    isPR: {
      type: Boolean,
      default: false,
    },
    prTypes: {
      type: [String],
      enum: PR_TYPES,
      default: [],
    },
  },
  { _id: true }
);

const ExerciseLogSchema = new mongoose.Schema<IWorkoutExerciseLog>(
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
    notes: {
      type: String,
      trim: true,
    },
    sets: {
      type: [SetSchema],
      default: [],
    },
  },
  { _id: true }
);

const WorkoutSummarySchema = new mongoose.Schema<IWorkoutSummary>(
  {
    totalVolume: { type: Number, default: 0 },
    totalSets: { type: Number, default: 0 },
    workingSets: { type: Number, default: 0 },
    totalReps: { type: Number, default: 0 },
    musclesWorked: { type: [String], default: [] },
    prsCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const WorkoutLogSchema = new mongoose.Schema<IWorkoutLogDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    routineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Routine",
    },
    title: {
      type: String,
      trim: true,
      default: "Gym Workout",
    },
    status: {
      type: String,
      enum: WORKOUT_STATUSES,
      default: "in_progress",
      index: true,
    },
    duration: {
      type: Number,
      min: 0,
      max: 360,
      default: 0,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
    },
    exercises: {
      type: [ExerciseLogSchema],
      default: [],
    },
    summary: {
      type: WorkoutSummarySchema,
      default: () => ({
        totalVolume: 0,
        totalSets: 0,
        workingSets: 0,
        totalReps: 0,
        musclesWorked: [],
        prsCount: 0,
      }),
    },
    isPosted: {
      type: Boolean,
      default: false,
      index: true,
    },
    postedAt: {
      type: Date,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    photo: {
      type: String,
      trim: true,
    },
    visibility: {
      type: String,
      enum: SHARE_VISIBILITIES,
      default: "public",
    },
    shareStyle: {
      type: String,
      enum: SHARE_STYLES,
      default: "instagram-card",
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    commentsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

WorkoutLogSchema.index({ userId: 1, date: -1 });
WorkoutLogSchema.index({ userId: 1, status: 1, createdAt: -1 });
WorkoutLogSchema.index({ isPosted: 1, visibility: 1, postedAt: -1 });

const WorkoutLog = mongoose.model<IWorkoutLogDocument>(
  "WorkoutLog",
  WorkoutLogSchema
);
export default WorkoutLog;
