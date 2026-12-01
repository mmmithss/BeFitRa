import type { Types } from "mongoose";
import type { IWorkoutLogDocument } from "../models/WorkoutLog.js";
import type { IUserDocument } from "../models/User.js";
import { computeWorkoutSummary } from "./pr.service.js";

export interface ShareCardExerciseItem {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle?: string;
  setsCount: number;
  totalVolume: number;
  hasPR: boolean;
  bestSet: {
    weight?: number;
    reps?: number;
    isPR: boolean;
  } | null;
}

export interface ShareCardData {
  postId: string;
  title: string;
  caption?: string;
  photo?: string;
  shareStyle: string;
  visibility: string;
  postedAt?: Date;
  date: Date;
  durationMinutes: number;
  author: {
    _id: string;
    userName: string;
    name: string;
    profilePicture?: string;
  } | null;
  stats: {
    totalVolume: number;
    totalSets: number;
    workingSets: number;
    totalReps: number;
    exercisesCount: number;
    prsCount: number;
    musclesWorked: string[];
  };
  prHighlights: Array<{
    exerciseName: string;
    weight?: number;
    reps?: number;
    prTypes: string[];
  }>;
  exercisesBreakdown: ShareCardExerciseItem[];
  social: {
    likesCount: number;
    commentsCount: number;
    isLikedByMe: boolean;
  };
}

export function buildShareCardData(
  log: IWorkoutLogDocument,
  author: Pick<
    IUserDocument,
    "_id" | "userName" | "name" | "profilePicture"
  > | null,
  viewerUserId?: Types.ObjectId
): ShareCardData {
  const summary =
    log.summary && log.summary.totalSets > 0
      ? log.summary
      : computeWorkoutSummary(log.exercises);

  const prHighlights: ShareCardData["prHighlights"] = [];
  const exercisesBreakdown: ShareCardExerciseItem[] = log.exercises.map(
    (ex) => {
      let exVolume = 0;
      let bestSet: ShareCardExerciseItem["bestSet"] = null;
      let bestScore = -1;
      let hasPR = false;

      for (const s of ex.sets) {
        if (s.isCompleted === false) continue;
        const w = s.weight ?? 0;
        const r = s.reps ?? 0;
        if (s.type !== "warmup") {
          exVolume += w * r;
        }
        if (s.isPR) {
          hasPR = true;
          prHighlights.push({
            exerciseName: ex.exerciseName,
            weight: s.weight,
            reps: s.reps,
            prTypes: s.prTypes ?? [],
          });
        }
        const rank = w * 1000 + r;
        if (rank > bestScore) {
          bestScore = rank;
          bestSet = {
            weight: s.weight,
            reps: s.reps,
            isPR: Boolean(s.isPR),
          };
        }
      }

      return {
        exerciseId: ex.exerciseId.toString(),
        exerciseName: ex.exerciseName,
        primaryMuscle: ex.primaryMuscle,
        setsCount: ex.sets.filter((s) => s.isCompleted !== false).length,
        totalVolume: Math.round(exVolume * 100) / 100,
        hasPR,
        bestSet,
      };
    }
  );

  const isLikedByMe = viewerUserId
    ? log.likes.some((id) => id.equals(viewerUserId))
    : false;

  return {
    postId: log._id.toString(),
    title: log.title,
    caption: log.caption,
    photo: log.photo,
    shareStyle: log.shareStyle,
    visibility: log.visibility,
    postedAt: log.postedAt,
    date: log.date,
    durationMinutes: log.duration,
    author: author
      ? {
          _id: author._id.toString(),
          userName: author.userName,
          name: author.name,
          profilePicture: author.profilePicture,
        }
      : null,
    stats: {
      totalVolume: summary.totalVolume,
      totalSets: summary.totalSets,
      workingSets: summary.workingSets,
      totalReps: summary.totalReps,
      exercisesCount: log.exercises.length,
      prsCount: summary.prsCount,
      musclesWorked: summary.musclesWorked,
    },
    prHighlights,
    exercisesBreakdown,
    social: {
      likesCount: log.likes.length,
      commentsCount: log.commentsCount,
      isLikedByMe,
    },
  };
}
