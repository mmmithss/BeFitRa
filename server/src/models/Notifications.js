import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  from: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  to: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ["follow", "like", "comment"]
  },
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "WorkoutLog",
    default: null
  },
  comment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Comments",
    default: null
  }
}, {timestamps: true});

const Notifications = mongoose.model("Notifications", notificationSchema);

export default Notifications;