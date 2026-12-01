import mongoose, { type Document, type Types } from "mongoose";
import { PR_TYPES, type PRType } from "./WorkoutLog.js";

export const NOTIFICATION_TYPES = ["follow", "like", "comment", "pr"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface INotificationMetadata {
  exerciseId?: Types.ObjectId;
  exerciseName?: string;
  prTypes?: PRType[];
  previousValue?: number;
  newValue?: number;
  unit?: string;
  message?: string;
}

export interface INotification {
  from: Types.ObjectId;
  to: Types.ObjectId;
  type: NotificationType;
  post?: Types.ObjectId | null;
  comment?: Types.ObjectId | null;
  read: boolean;
  metadata?: INotificationMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotificationDocument extends INotification, Document {
  _id: Types.ObjectId;
}

const notificationSchema = new mongoose.Schema<INotificationDocument>(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: NOTIFICATION_TYPES,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutLog",
      default: null,
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comments",
      default: null,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      exerciseId: {
        type: mongoose.Schema.Types.ObjectId,
      },
      exerciseName: String,
      prTypes: {
        type: [String],
        enum: PR_TYPES,
      },
      previousValue: Number,
      newValue: Number,
      unit: String,
      message: String,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ to: 1, createdAt: -1 });

const Notifications = mongoose.model<INotificationDocument>(
  "Notifications",
  notificationSchema
);

export default Notifications;
