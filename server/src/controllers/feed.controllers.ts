import asyncHandler from "express-async-handler";
import WorkoutLog, { type IWorkoutLogDocument } from "../models/WorkoutLog.js";
import Comments from "../models/Comments.js";
import Notifications from "../models/Notifications.js";
import User, { type IUserDocument } from "../models/User.js";
import { buildShareCardData } from "../services/share.service.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";
import type { ShareWorkoutInput } from "../schemas/validation.schemas.js";

function canViewSharedLog(
  log: IWorkoutLogDocument,
  viewer: IUserDocument
): boolean {
  if (log.userId.equals(viewer._id)) return true;
  if (!log.isPosted) return false;
  if (log.visibility === "public") return true;
  if (log.visibility === "followers") {
    return viewer.following.some((id) => id.equals(log.userId));
  }
  return false;
}

export const shareWorkout = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = req.params.logId!;
  const body = req.body as ShareWorkoutInput;
  devLog.enter("shareWorkout", {
    logId,
    userId: currentUser._id.toString(),
    visibility: body.visibility,
  });

  const log = await WorkoutLog.findById(logId);
  if (!log) {
    throw new AppError(404, "Workout log not found", "WORKOUT_LOG_NOT_FOUND");
  }
  if (!log.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only share your own workout logs",
      "FORBIDDEN"
    );
  }
  if (log.status !== "completed") {
    throw new AppError(
      400,
      "Finish the workout before sharing it",
      "WORKOUT_NOT_COMPLETED"
    );
  }

  log.isPosted = true;
  log.postedAt = log.postedAt ?? new Date();
  if (body.caption !== undefined) log.caption = body.caption;
  if (body.photo !== undefined) log.photo = body.photo;
  log.visibility = body.visibility;
  log.shareStyle = body.shareStyle;

  await log.save();

  const shareCard = buildShareCardData(log, currentUser, currentUser._id);
  devLog.exit("shareWorkout", { postId: log._id.toString() });
  res.status(200).json({
    success: true,
    log,
    shareCard,
  });
});

export const getShareCard = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const logId = req.params.logId!;
  devLog.enter("getShareCard", { logId, userId: currentUser._id.toString() });

  const log = await WorkoutLog.findById(logId);
  if (!log) {
    throw new AppError(404, "Workout log not found", "WORKOUT_LOG_NOT_FOUND");
  }
  if (!canViewSharedLog(log, currentUser)) {
    throw new AppError(
      403,
      "You do not have permission to view this workout card",
      "FORBIDDEN"
    );
  }

  const author = await User.findById(log.userId).select(
    "userName name profilePicture"
  );
  const shareCard = buildShareCardData(log, author, currentUser._id);

  devLog.exit("getShareCard", { postId: log._id.toString() });
  res.status(200).json({ success: true, shareCard });
});

export const getFeed = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const query = (req.validatedQuery ?? {}) as {
    page?: number;
    limit?: number;
    scope?: "all" | "following";
  };
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const scope = query.scope ?? "all";
  const skip = (page - 1) * limit;

  devLog.enter("getFeed", {
    userId: currentUser._id.toString(),
    scope,
    page,
    limit,
  });

  const followedIds = currentUser.following;
  const filter =
    scope === "following"
      ? {
          isPosted: true,
          $or: [
            { userId: currentUser._id },
            {
              userId: { $in: followedIds },
              visibility: { $in: ["public", "followers"] },
            },
          ],
        }
      : {
          isPosted: true,
          $or: [
            { visibility: "public" },
            { userId: currentUser._id },
            { userId: { $in: followedIds }, visibility: "followers" },
          ],
        };

  const [posts, total] = await Promise.all([
    WorkoutLog.find(filter)
      .populate("userId", "userName name profilePicture")
      .sort({ postedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    WorkoutLog.countDocuments(filter),
  ]);

  const feed = posts.map((post) => {
    const author = post.userId as unknown as Pick<
      IUserDocument,
      "_id" | "userName" | "name" | "profilePicture"
    > | null;
    return buildShareCardData(post, author, currentUser._id);
  });

  devLog.exit("getFeed", { count: feed.length, total });
  res.status(200).json({
    success: true,
    feed,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

export const toggleLikePost = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const postId = req.params.postId!;
  devLog.enter("toggleLikePost", {
    postId,
    userId: currentUser._id.toString(),
  });

  const post = await WorkoutLog.findById(postId);
  if (!post || !post.isPosted) {
    throw new AppError(404, "Shared workout post not found", "POST_NOT_FOUND");
  }
  if (!canViewSharedLog(post, currentUser)) {
    throw new AppError(403, "You cannot interact with this post", "FORBIDDEN");
  }

  const alreadyLiked = post.likes.some((id) => id.equals(currentUser._id));
  if (alreadyLiked) {
    post.likes = post.likes.filter((id) => !id.equals(currentUser._id));
  } else {
    post.likes.push(currentUser._id);
    if (!post.userId.equals(currentUser._id)) {
      await Notifications.create({
        from: currentUser._id,
        to: post.userId,
        type: "like",
        post: post._id,
      });
    }
  }

  await post.save();

  devLog.exit("toggleLikePost", {
    liked: !alreadyLiked,
    likesCount: post.likes.length,
  });
  res.status(200).json({
    success: true,
    liked: !alreadyLiked,
    likesCount: post.likes.length,
  });
});

export const getPostComments = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const postId = req.params.postId!;
  const query = (req.validatedQuery ?? {}) as { page?: number; limit?: number };
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const skip = (page - 1) * limit;

  devLog.enter("getPostComments", { postId, page, limit });

  const post = await WorkoutLog.findById(postId);
  if (!post || !post.isPosted) {
    throw new AppError(404, "Shared workout post not found", "POST_NOT_FOUND");
  }
  if (!canViewSharedLog(post, currentUser)) {
    throw new AppError(403, "You cannot view this post", "FORBIDDEN");
  }

  const [comments, total] = await Promise.all([
    Comments.find({ postId: post._id })
      .populate("userId", "userName name profilePicture")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Comments.countDocuments({ postId: post._id }),
  ]);

  devLog.exit("getPostComments", { count: comments.length, total });
  res.status(200).json({
    success: true,
    comments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

export const createPostComment = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const postId = req.params.postId!;
  const { text } = req.body as { text: string };
  devLog.enter("createPostComment", {
    postId,
    userId: currentUser._id.toString(),
  });

  const post = await WorkoutLog.findById(postId);
  if (!post || !post.isPosted) {
    throw new AppError(404, "Shared workout post not found", "POST_NOT_FOUND");
  }
  if (!canViewSharedLog(post, currentUser)) {
    throw new AppError(403, "You cannot comment on this post", "FORBIDDEN");
  }

  const comment = await Comments.create({
    userId: currentUser._id,
    postId: post._id,
    text,
  });

  await WorkoutLog.findByIdAndUpdate(post._id, { $inc: { commentsCount: 1 } });

  if (!post.userId.equals(currentUser._id)) {
    await Notifications.create({
      from: currentUser._id,
      to: post.userId,
      type: "comment",
      post: post._id,
      comment: comment._id,
    });
  }

  const populated = await comment.populate(
    "userId",
    "userName name profilePicture"
  );

  devLog.exit("createPostComment", { commentId: comment._id.toString() });
  res.status(201).json({ success: true, comment: populated });
});

export const deletePostComment = asyncHandler(async (req, res) => {
  const currentUser = req.currentUser!;
  const { postId, commentId } = req.params;
  devLog.enter("deletePostComment", {
    postId,
    commentId,
    userId: currentUser._id.toString(),
  });

  const comment = await Comments.findOne({ _id: commentId, postId });
  if (!comment) {
    throw new AppError(404, "Comment not found", "COMMENT_NOT_FOUND");
  }
  if (!comment.userId.equals(currentUser._id)) {
    throw new AppError(
      403,
      "You can only delete your own comments",
      "FORBIDDEN"
    );
  }

  await comment.deleteOne();
  await WorkoutLog.findByIdAndUpdate(postId, { $inc: { commentsCount: -1 } });

  devLog.exit("deletePostComment", { commentId });
  res.status(200).json({ success: true, message: "Comment deleted" });
});
