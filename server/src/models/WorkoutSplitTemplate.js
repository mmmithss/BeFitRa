import mongoose from "mongoose";

// ---- Set Schema ----
const TemplateSetSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      "warmup", "working", "drop", "amrap"
    ],
    default: "working"
  },
  targetReps: {
    type: String
  }, // e.g. "8-12"
  suggestedWeight: {
    type: Number
  }, // optional
  notes: {
    type: String
  }
}, {_id: false});

// ---- Exercise Schema ----
const TemplateExerciseSchema = new mongoose.Schema({
  exercise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Exercise",
    required: true
  },
  variation: {
    type: String
  },
  sets: [TemplateSetSchema],
  notes: {
    type: String
  }
}, {_id: false});

// ---- Workout Template (Embedded) ----
const EmbeddedWorkoutTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  }, // e.g. "Push Day"
  description: {
    type: String
  },
  exercises: [TemplateExerciseSchema],
  isPublic: {
    type: Boolean,
    default: false
  }
}, {_id: false});

// ---- Workout Split Template ----
const WorkoutSplitTemplateSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  name: {
    type: String,
    required: true
  }, // e.g. "Push/Pull/Legs"
  description: {
    type: String
  },
  workouts: [EmbeddedWorkoutTemplateSchema], // array of embedded workout templates
  isPublic: {
    type: Boolean,
    default: false
  }
}, {timestamps: true});

export default mongoose.model("WorkoutSplitTemplate", WorkoutSplitTemplateSchema);
