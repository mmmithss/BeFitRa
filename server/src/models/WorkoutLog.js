import mongoose from "mongoose";

const SetSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["warmup", "working", "drop", "failure"],
      required: true,
    },
    weight: {
      type: Number,
    }, // in kg or lbs
    reps: {
      type: Number,
    },
    previous: {
      weight: Number,
      reps: Number,
    }, // from last workout for reference
  },
  { _id: false }
);

const ExerciseLogSchema = new mongoose.Schema(
  {
    exercise: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exercise",
      required: true,
    },
    sets: [SetSchema],
  },
  { _id: false }
);

const WorkoutLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
    }, // optional, e.g. "Push Day", "Leg Day"
    duration: {
      type: Number, // in minutes
      min: 10,
      max: 240, // 4 hours
      required: true,
    },
    exercises: [ExerciseLogSchema],
    isPosted: {
      type: Boolean,
      default: false,
    }, // true if shared as a post
    notes: {
      type: String,
    }, // optional workout notes
    date: {
      type: Date,
      default: Date.now,
    },
    photo: String, // optional
  },
  { timestamps: true }
);

const WorkoutLog = mongoose.model("WorkoutLog", WorkoutLogSchema);
export default WorkoutLog;
