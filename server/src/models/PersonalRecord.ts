import mongoose, { type Document, type Types } from "mongoose";

export interface IRecordMetric {
  value: number;
  weight?: number;
  reps?: number;
  logId: Types.ObjectId;
  achievedAt: Date;
}

export interface IPersonalRecord {
  userId: Types.ObjectId;
  exerciseId: Types.ObjectId;
  exerciseModel: "Exercise" | "CustomExercise";
  exerciseName: string;
  maxWeight?: IRecordMetric;
  estimated1RM?: IRecordMetric;
  maxSetVolume?: IRecordMetric;
  maxSessionVolume?: IRecordMetric;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPersonalRecordDocument extends IPersonalRecord, Document {
  _id: Types.ObjectId;
}

const recordMetricSchema = new mongoose.Schema<IRecordMetric>(
  {
    value: { type: Number, required: true },
    weight: { type: Number },
    reps: { type: Number },
    logId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutLog",
      required: true,
    },
    achievedAt: { type: Date, required: true },
  },
  { _id: false }
);

const personalRecordSchema = new mongoose.Schema<IPersonalRecordDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "exerciseModel",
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
    },
    maxWeight: recordMetricSchema,
    estimated1RM: recordMetricSchema,
    maxSetVolume: recordMetricSchema,
    maxSessionVolume: recordMetricSchema,
  },
  { timestamps: true }
);

personalRecordSchema.index(
  { userId: 1, exerciseId: 1, exerciseModel: 1 },
  { unique: true }
);

const PersonalRecord = mongoose.model<IPersonalRecordDocument>(
  "PersonalRecord",
  personalRecordSchema
);
export default PersonalRecord;
