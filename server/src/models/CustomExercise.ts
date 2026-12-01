import mongoose, { type Document, type Types } from "mongoose";
import {
  MUSCLE_GROUPS,
  TRACKING_TYPES,
  type MuscleGroup,
  type TrackingType,
} from "./Exercise.js";

export const CUSTOM_EQUIPMENT = [
  "bodyweight",
  "dumbbell",
  "kettlebell",
  "barbell",
  "cable",
  "machine",
  "smith_machine",
  "ez_bar",
  "other",
] as const;

export type CustomEquipment = (typeof CUSTOM_EQUIPMENT)[number];

export interface ICustomExercise {
  userId: Types.ObjectId;
  name: string;
  description?: string;
  image: string;
  targetMuscles: MuscleGroup[];
  equipment: CustomEquipment[];
  trackingType: TrackingType;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICustomExerciseDocument extends ICustomExercise, Document {
  _id: Types.ObjectId;
}

const customExerciseSchema = new mongoose.Schema<ICustomExerciseDocument>(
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
    image: {
      type: String,
      trim: true,
      default: "https://placehold.co/600x400/111111/FFFFFF?text=Custom+Exercise",
    },
    targetMuscles: {
      type: [String],
      enum: MUSCLE_GROUPS,
      required: true,
    },
    equipment: {
      type: [String],
      enum: CUSTOM_EQUIPMENT,
      required: true,
    },
    trackingType: {
      type: String,
      enum: TRACKING_TYPES,
      default: "weight_reps",
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const CustomExercise = mongoose.model<ICustomExerciseDocument>(
  "CustomExercise",
  customExerciseSchema
);
export default CustomExercise;
