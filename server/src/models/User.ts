import mongoose, { type Document, type Types } from "mongoose";
import { nanoid } from "nanoid";

export interface IUserStreak {
  current: number;
  longest: number;
  lastWorkoutDate?: Date;
  currentWeekWorkouts: number;
  weekStartDate?: Date;
}

export interface IUser {
  userName: string;
  clerkId: string;
  name: string;
  email?: string;
  profilePicture?: string;
  dateOfBirth?: Date;
  age?: number;
  gender?: "male" | "female" | "other";
  height?: number;
  weight?: number;
  isBodyMetricsPublic: boolean;
  hasCompletedSetup: boolean;
  preferences: {
    unitSystem: "metric" | "imperial";
    experienceLevel?: "beginner" | "intermediate" | "advanced";
    weeklyGoalDays: number;
    restTimers: {
      compoundSeconds: number;
      otherSeconds: number;
    };
  };
  streak: IUserStreak;
  workoutSplits: Types.ObjectId[];
  routines: Types.ObjectId[];
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
  customExercises: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  _id: Types.ObjectId;
}

export function computeAgeFromDOB(
  dob?: Date | string | null,
  referenceDate: Date = new Date()
): number | undefined {
  if (!dob) return undefined;
  const birth = dob instanceof Date ? dob : new Date(dob);
  if (Number.isNaN(birth.getTime())) return undefined;

  let age = referenceDate.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = referenceDate.getUTCMonth() - birth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && referenceDate.getUTCDate() < birth.getUTCDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? age : undefined;
}

const userSchema = new mongoose.Schema<IUserDocument>(
  {
    userName: {
      type: String,
      unique: true,
      required: true,
      trim: true,
      default: () => `fit_${nanoid(8)}`,
    },
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    profilePicture: {
      type: String,
      default: "",
    },
    dateOfBirth: {
      type: Date,
    },
    age: {
      type: Number,
      min: 13,
      max: 100,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    height: Number,
    weight: Number,
    isBodyMetricsPublic: {
      type: Boolean,
      default: false,
    },
    hasCompletedSetup: {
      type: Boolean,
      default: false,
    },
    preferences: {
      unitSystem: {
        type: String,
        enum: ["metric", "imperial"],
        default: "metric",
      },
      experienceLevel: {
        type: String,
        enum: ["beginner", "intermediate", "advanced"],
      },
      weeklyGoalDays: {
        type: Number,
        min: 1,
        max: 7,
        default: 4,
      },
      restTimers: {
        compoundSeconds: {
          type: Number,
          min: 15,
          max: 600,
          default: 180,
        },
        otherSeconds: {
          type: Number,
          min: 15,
          max: 600,
          default: 120,
        },
      },
    },
    streak: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastWorkoutDate: { type: Date },
      currentWeekWorkouts: { type: Number, default: 0 },
      weekStartDate: { type: Date },
    },
    workoutSplits: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkoutSplitTemplate",
      },
    ],
    routines: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Routine",
      },
    ],
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    customExercises: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CustomExercise",
      },
    ],
  },
  { timestamps: true }
);

const User = mongoose.model<IUserDocument>("User", userSchema);
export default User;
