import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  userName: {
    type: String,
    unique: true,
    required: true,
    default: () => `fit_${nanoid(8)}` // e.g., fit_k4j8s9qp
  },
  clerkId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    unique: true,
    sparse: true, // in case OAuth doesn't give email
    lowercase: true,
    trim: true
  },

  profilePicture: String,

  age: {
    type: Number,
    min: 13,
    max: 100
  },
  gender: {
    type: String,
    enum: ["male", "female", "other"]
  },
  height: Number,
  weight: Number,

  preferences: {
    unitSystem: {
      type: String,
      enum: [
        "metric", "imperial"
      ],
      default: "metric"
    },
    experienceLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"]
    }
  },

  workoutSplits: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutSplitTemplate"
    }
  ],

  followers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  ],
  following: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  ],
  customExercises: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CustomExercise"
    }
  ]
}, {timestamps: true});

//pre hook for password if no oauth
userSchema.pre("save", async function (next) {
  if (!this.oauthId) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

const User = mongoose.model("User", userSchema);
export default User;
