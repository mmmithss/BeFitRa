import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    unique: true,
    required: true,
    default: () => `fit_${nanoid(8)}` // e.g., fit_k4j8s9qp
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
  oauthProvider: {
    type: String // e.g., "google", "instagram"
  },
  oauthId: {
    type: String // ID from OAuth provider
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

  workoutPlans: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan"
    }
  ],
  workoutLogs: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutLog"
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
