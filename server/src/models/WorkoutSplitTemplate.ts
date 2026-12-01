import mongoose, { type Document, type Types } from "mongoose";

const TemplateSetSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["warmup", "working", "drop", "amrap"],
      default: "working",
    },
    targetReps: {
      type: String,
    },
    suggestedWeight: {
      type: Number,
    },
    notes: {
      type: String,
    },
  },
  { _id: false }
);

const TemplateExerciseSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "workouts.exercises.exerciseModel",
      required: true,
    },
    exerciseModel: {
      type: String,
      enum: ["Exercise", "CustomExercise"],
      default: "Exercise",
      required: true,
    },
    variation: {
      type: String,
    },
    sets: [TemplateSetSchema],
    notes: {
      type: String,
    },
  },
  { _id: false }
);

const EmbeddedWorkoutTemplateSchema = new mongoose.Schema(
  {
    routineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Routine",
    },
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    exercises: [TemplateExerciseSchema],
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

export interface IWorkoutSplitTemplate {
  userId: Types.ObjectId;
  name: string;
  description?: string;
  workouts: Array<{
    routineId?: Types.ObjectId;
    name: string;
    description?: string;
    exercises: Array<{
      exerciseId: Types.ObjectId;
      exerciseModel: "Exercise" | "CustomExercise";
      variation?: string;
      sets: Array<{
        type: "warmup" | "working" | "drop" | "amrap";
        targetReps?: string;
        suggestedWeight?: number;
        notes?: string;
      }>;
      notes?: string;
    }>;
    isPublic: boolean;
  }>;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWorkoutSplitTemplateDocument
  extends IWorkoutSplitTemplate,
    Document {
  _id: Types.ObjectId;
}

const WorkoutSplitTemplateSchema =
  new mongoose.Schema<IWorkoutSplitTemplateDocument>(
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
      workouts: {
        type: [EmbeddedWorkoutTemplateSchema],
        default: [],
      },
      isPublic: {
        type: Boolean,
        default: false,
      },
    },
    { timestamps: true }
  );

const WorkoutSplitTemplate = mongoose.model<IWorkoutSplitTemplateDocument>(
  "WorkoutSplitTemplate",
  WorkoutSplitTemplateSchema
);
export default WorkoutSplitTemplate;
