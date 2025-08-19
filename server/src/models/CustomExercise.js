import mongoose from "mongoose";
import {use} from "react";

const customExerciseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    trim: true
  },
  targetMuscles: {
    //e.g. chest, biceps providing options to select and add to the string
    type: [String],
    enum: [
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
      "neck"
    ],
    required: true
  },
  equipment: {
    type: [String],
    enum: [
      "bodyweight",
      "dumbbell",
      "kettlebell",
      "barbell",
      "cable",
      "machine",
      "other"
    ],
    required: true
  },
  isPublic: {
    type: Boolean,
    default: false
  }
}, {timestamps: true});

export default mongoose.model("CustomExercise", customExerciseSchema);