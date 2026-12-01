import mongoose, { type Document, type Types } from "mongoose";

export interface IComment {
  userId: Types.ObjectId;
  postId: Types.ObjectId;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommentDocument extends IComment, Document {
  _id: Types.ObjectId;
}

const commentsSchema = new mongoose.Schema<ICommentDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutLog",
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

commentsSchema.index({ postId: 1, createdAt: -1 });

const Comments = mongoose.model<ICommentDocument>("Comments", commentsSchema);

export default Comments;
