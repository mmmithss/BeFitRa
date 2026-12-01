import type { Types } from "mongoose";
import WorkoutLog, {
  type IWorkoutExerciseLog,
  type IWorkoutLogDocument,
  type IWorkoutSet,
  type IWorkoutSummary,
  type PRType,
} from "../models/WorkoutLog.js";
import PersonalRecord from "../models/PersonalRecord.js";
import Notifications, {
  type INotificationDocument,
} from "../models/Notifications.js";
import { devLog } from "../utils/devLogger.js";

export interface PRAchievement {
  exerciseId: string;
  exerciseName: string;
  prTypes: PRType[];
  previousBestWeight?: number;
  newBestWeight?: number;
  previousBest1RM?: number;
  newBest1RM?: number;
  previousBestSessionVolume?: number;
  newBestSessionVolume?: number;
  unit: string;
}

export function calculateEstimated1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 100) / 100;
}

export function computeWorkoutSummary(
  exercises: IWorkoutExerciseLog[]
): IWorkoutSummary {
  devLog.enter("computeWorkoutSummary", { exerciseCount: exercises.length });

  let totalVolume = 0;
  let totalSets = 0;
  let workingSets = 0;
  let totalReps = 0;
  let prsCount = 0;
  const musclesSet = new Set<string>();

  for (const ex of exercises) {
    if (ex.primaryMuscle) {
      musclesSet.add(ex.primaryMuscle);
    }
    for (const set of ex.sets) {
      if (set.isCompleted === false) continue;
      totalSets += 1;
      const reps = set.reps ?? 0;
      const weight = set.weight ?? 0;
      totalReps += reps;
      if (set.type !== "warmup") {
        workingSets += 1;
        totalVolume += weight * reps;
      }
      if (set.isPR) {
        prsCount += 1;
      }
    }
  }

  const summary: IWorkoutSummary = {
    totalVolume: Math.round(totalVolume * 100) / 100,
    totalSets,
    workingSets,
    totalReps,
    musclesWorked: Array.from(musclesSet),
    prsCount,
  };

  devLog.exit("computeWorkoutSummary", summary as unknown as Record<string, unknown>);
  return summary;
}

/**
 * Finds the user's most recent completed performance for a given exercise
 * so live sets can populate `previous: { weight, reps }`.
 */
export async function getPreviousExerciseSets(
  userId: Types.ObjectId,
  exerciseId: Types.ObjectId,
  excludeLogId?: Types.ObjectId
): Promise<Array<{ weight?: number; reps?: number }>> {
  const filter: Record<string, unknown> = {
    userId,
    status: "completed",
    "exercises.exerciseId": exerciseId,
  };
  if (excludeLogId) {
    filter._id = { $ne: excludeLogId };
  }

  const prevLog = await WorkoutLog.findOne(filter).sort({
    date: -1,
    createdAt: -1,
  });
  if (!prevLog) return [];

  const matched = prevLog.exercises.find(
    (e) => e.exerciseId.toString() === exerciseId.toString()
  );
  if (!matched) return [];

  return matched.sets.map((s) => ({
    weight: s.weight,
    reps: s.reps,
  }));
}

interface HistoricalBaseline {
  maxWeight: number;
  estimated1RM: number;
  maxSetVolume: number;
  maxSessionVolume: number;
}

async function getHistoricalBaselineFromLogs(
  userId: Types.ObjectId,
  exerciseId: Types.ObjectId,
  excludeLogId: Types.ObjectId
): Promise<HistoricalBaseline | null> {
  const previousLogs = await WorkoutLog.find({
    userId,
    status: "completed",
    _id: { $ne: excludeLogId },
    "exercises.exerciseId": exerciseId,
  }).select("exercises");

  if (previousLogs.length === 0) return null;

  let maxWeight = 0;
  let estimated1RM = 0;
  let maxSetVolume = 0;
  let maxSessionVolume = 0;

  for (const prevLog of previousLogs) {
    for (const ex of prevLog.exercises) {
      if (ex.exerciseId.toString() !== exerciseId.toString()) continue;
      let sessionVol = 0;
      for (const s of ex.sets) {
        if (s.isCompleted === false || s.type === "warmup") continue;
        const w = s.weight ?? 0;
        const r = s.reps ?? 0;
        const vol = w * r;
        const e1rm = calculateEstimated1RM(w, r);
        if (w > maxWeight) maxWeight = w;
        if (e1rm > estimated1RM) estimated1RM = e1rm;
        if (vol > maxSetVolume) maxSetVolume = vol;
        sessionVol += vol;
      }
      if (sessionVol > maxSessionVolume) maxSessionVolume = sessionVol;
    }
  }

  return maxWeight > 0 || maxSetVolume > 0
    ? { maxWeight, estimated1RM, maxSetVolume, maxSessionVolume }
    : null;
}

/**
 * Compares each completed exercise in a workout log against the user's previous
 * records/workouts, updates PersonalRecord, flags PR sets, and automatically
 * creates "pr" notifications when a previous personal record is beaten.
 */
export async function detectAndRecordPRs(
  log: IWorkoutLogDocument,
  unitSystem: "metric" | "imperial" = "metric"
): Promise<{
  prsAchieved: PRAchievement[];
  notifications: INotificationDocument[];
}> {
  devLog.enter("detectAndRecordPRs", {
    logId: log._id.toString(),
    userId: log.userId.toString(),
  });

  const unit = unitSystem === "imperial" ? "lbs" : "kg";
  const prsAchieved: PRAchievement[] = [];
  const notifications: INotificationDocument[] = [];
  const now = log.endedAt ?? log.date ?? new Date();

  for (const exerciseLog of log.exercises) {
    const workingSets = exerciseLog.sets.filter(
      (s) => s.isCompleted !== false && s.type !== "warmup"
    );
    if (workingSets.length === 0) continue;

    // Reset PR flags before computing cleanly
    for (const s of exerciseLog.sets) {
      s.isPR = false;
      s.prTypes = [];
    }

    let existingRecord = await PersonalRecord.findOne({
      userId: log.userId,
      exerciseId: exerciseLog.exerciseId,
      exerciseModel: exerciseLog.exerciseModel,
    });

    let baseline: HistoricalBaseline | null = null;
    if (existingRecord) {
      baseline = {
        maxWeight: existingRecord.maxWeight?.value ?? 0,
        estimated1RM: existingRecord.estimated1RM?.value ?? 0,
        maxSetVolume: existingRecord.maxSetVolume?.value ?? 0,
        maxSessionVolume: existingRecord.maxSessionVolume?.value ?? 0,
      };
    } else {
      baseline = await getHistoricalBaselineFromLogs(
        log.userId,
        exerciseLog.exerciseId,
        log._id
      );
    }

    // Compute current session peaks
    let bestWeight = 0;
    let bestWeightReps = 0;
    let best1RM = 0;
    let best1RMWeight = 0;
    let best1RMReps = 0;
    let bestSetVolume = 0;
    let bestSetVolWeight = 0;
    let bestSetVolReps = 0;
    let sessionVolume = 0;

    for (const s of workingSets) {
      const w = s.weight ?? 0;
      const r = s.reps ?? 0;
      const vol = w * r;
      const e1rm = calculateEstimated1RM(w, r);
      sessionVolume += vol;

      if (w > bestWeight || (w === bestWeight && r > bestWeightReps)) {
        bestWeight = w;
        bestWeightReps = r;
      }
      if (e1rm > best1RM) {
        best1RM = e1rm;
        best1RMWeight = w;
        best1RMReps = r;
      }
      if (vol > bestSetVolume) {
        bestSetVolume = vol;
        bestSetVolWeight = w;
        bestSetVolReps = r;
      }
    }

    // First-ever logged session establishes baseline without firing a PR notification
    if (!baseline) {
      if (bestWeight > 0 || bestSetVolume > 0) {
        await PersonalRecord.findOneAndUpdate(
          {
            userId: log.userId,
            exerciseId: exerciseLog.exerciseId,
            exerciseModel: exerciseLog.exerciseModel,
          },
          {
            $set: {
              exerciseName: exerciseLog.exerciseName,
              maxWeight: {
                value: bestWeight,
                reps: bestWeightReps,
                logId: log._id,
                achievedAt: now,
              },
              estimated1RM: {
                value: best1RM,
                weight: best1RMWeight,
                reps: best1RMReps,
                logId: log._id,
                achievedAt: now,
              },
              maxSetVolume: {
                value: bestSetVolume,
                weight: bestSetVolWeight,
                reps: bestSetVolReps,
                logId: log._id,
                achievedAt: now,
              },
              maxSessionVolume: {
                value: sessionVolume,
                logId: log._id,
                achievedAt: now,
              },
            },
          },
          { upsert: true, new: true }
        );
      }
      continue;
    }

    const beatenTypes = new Set<PRType>();
    const recordUpdates: Record<string, unknown> = {
      exerciseName: exerciseLog.exerciseName,
    };

    if (bestWeight > baseline.maxWeight && bestWeight > 0) {
      beatenTypes.add("max_weight");
      recordUpdates.maxWeight = {
        value: bestWeight,
        reps: bestWeightReps,
        logId: log._id,
        achievedAt: now,
      };
    }

    if (best1RM > baseline.estimated1RM && best1RM > 0) {
      beatenTypes.add("estimated_1rm");
      recordUpdates.estimated1RM = {
        value: best1RM,
        weight: best1RMWeight,
        reps: best1RMReps,
        logId: log._id,
        achievedAt: now,
      };
    }

    if (bestSetVolume > baseline.maxSetVolume && bestSetVolume > 0) {
      beatenTypes.add("max_set_volume");
      recordUpdates.maxSetVolume = {
        value: bestSetVolume,
        weight: bestSetVolWeight,
        reps: bestSetVolReps,
        logId: log._id,
        achievedAt: now,
      };
    }

    if (sessionVolume > baseline.maxSessionVolume && sessionVolume > 0) {
      beatenTypes.add("max_session_volume");
      recordUpdates.maxSessionVolume = {
        value: sessionVolume,
        logId: log._id,
        achievedAt: now,
      };
    }

    if (beatenTypes.size === 0) continue;

    // Flag sets that surpassed previous bests
    for (const s of workingSets) {
      const w = s.weight ?? 0;
      const r = s.reps ?? 0;
      const setPrTypes: PRType[] = [];
      if (w > baseline.maxWeight && w > 0) setPrTypes.push("max_weight");
      if (calculateEstimated1RM(w, r) > baseline.estimated1RM && w > 0 && r > 0) {
        setPrTypes.push("estimated_1rm");
      }
      if (w * r > baseline.maxSetVolume && w * r > 0) {
        setPrTypes.push("max_set_volume");
      }
      if (setPrTypes.length > 0) {
        s.isPR = true;
        s.prTypes = setPrTypes;
      }
    }

    // If only max_session_volume was beaten, tag the final working set
    if (
      beatenTypes.has("max_session_volume") &&
      !workingSets.some((s) => s.isPR)
    ) {
      const lastWorking = workingSets[workingSets.length - 1]!;
      lastWorking.isPR = true;
      lastWorking.prTypes = ["max_session_volume"];
    }

    existingRecord = await PersonalRecord.findOneAndUpdate(
      {
        userId: log.userId,
        exerciseId: exerciseLog.exerciseId,
        exerciseModel: exerciseLog.exerciseModel,
      },
      { $set: recordUpdates },
      { upsert: true, new: true }
    );

    const prTypes = Array.from(beatenTypes);
    const achievement: PRAchievement = {
      exerciseId: exerciseLog.exerciseId.toString(),
      exerciseName: exerciseLog.exerciseName,
      prTypes,
      unit,
      ...(beatenTypes.has("max_weight")
        ? { previousBestWeight: baseline.maxWeight, newBestWeight: bestWeight }
        : {}),
      ...(beatenTypes.has("estimated_1rm")
        ? { previousBest1RM: baseline.estimated1RM, newBest1RM: best1RM }
        : {}),
      ...(beatenTypes.has("max_session_volume")
        ? {
            previousBestSessionVolume: baseline.maxSessionVolume,
            newBestSessionVolume: sessionVolume,
          }
        : {}),
    };
    prsAchieved.push(achievement);

    const primaryMetricPrev = beatenTypes.has("max_weight")
      ? baseline.maxWeight
      : beatenTypes.has("estimated_1rm")
        ? baseline.estimated1RM
        : baseline.maxSessionVolume;
    const primaryMetricNew = beatenTypes.has("max_weight")
      ? bestWeight
      : beatenTypes.has("estimated_1rm")
        ? best1RM
        : sessionVolume;

    const notification = await Notifications.create({
      from: log.userId,
      to: log.userId,
      type: "pr",
      post: log._id,
      metadata: {
        exerciseId: exerciseLog.exerciseId,
        exerciseName: exerciseLog.exerciseName,
        prTypes,
        previousValue: primaryMetricPrev,
        newValue: primaryMetricNew,
        unit,
        message: `New PR on ${exerciseLog.exerciseName}: ${primaryMetricNew} ${unit} (previous: ${primaryMetricPrev} ${unit})`,
      },
    });
    notifications.push(notification);
  }

  devLog.exit("detectAndRecordPRs", { prsCount: prsAchieved.length });
  return { prsAchieved, notifications };
}

export interface SingleSetPRResult {
  isPR: boolean;
  prTypes: PRType[];
  exerciseName: string;
  previousBestWeight?: number;
  newBestWeight?: number;
  previousBest1RM?: number;
  newBest1RM?: number;
  unit: string;
  notification?: INotificationDocument;
}

/**
 * Evaluates a single newly added or updated set in real time during an active
 * workout. Compares against the user's PersonalRecord (or historical logs)
 * and immediately creates a "pr" notification if beaten.
 */
export async function detectSingleSetPR(
  log: IWorkoutLogDocument,
  exerciseEntry: IWorkoutExerciseLog,
  targetSet: IWorkoutSet,
  unitSystem: "metric" | "imperial" = "metric"
): Promise<SingleSetPRResult> {
  const unit = unitSystem === "imperial" ? "lbs" : "kg";
  devLog.enter("detectSingleSetPR", {
    logId: log._id.toString(),
    exerciseName: exerciseEntry.exerciseName,
  });

  if (targetSet.isCompleted === false || targetSet.type === "warmup") {
    targetSet.isPR = false;
    targetSet.prTypes = [];
    return {
      isPR: false,
      prTypes: [],
      exerciseName: exerciseEntry.exerciseName,
      unit,
    };
  }

  const w = targetSet.weight ?? 0;
  const r = targetSet.reps ?? 0;
  const setVol = w * r;
  const set1RM = calculateEstimated1RM(w, r);

  if (w <= 0 && setVol <= 0) {
    return {
      isPR: false,
      prTypes: [],
      exerciseName: exerciseEntry.exerciseName,
      unit,
    };
  }

  const existingRecord = await PersonalRecord.findOne({
    userId: log.userId,
    exerciseId: exerciseEntry.exerciseId,
    exerciseModel: exerciseEntry.exerciseModel,
  });

  const baseline = existingRecord
    ? {
        maxWeight: existingRecord.maxWeight?.value ?? 0,
        estimated1RM: existingRecord.estimated1RM?.value ?? 0,
        maxSetVolume: existingRecord.maxSetVolume?.value ?? 0,
      }
    : await getHistoricalBaselineFromLogs(
        log.userId,
        exerciseEntry.exerciseId,
        log._id
      );

  // Also check earlier completed working sets in this same workout session
  let sessionPriorMaxWeight = 0;
  let sessionPriorMax1RM = 0;
  let sessionPriorMaxSetVol = 0;
  for (const s of exerciseEntry.sets) {
    if (s === targetSet || s._id?.toString() === targetSet._id?.toString()) {
      continue;
    }
    if (s.isCompleted === false || s.type === "warmup") continue;
    const sw = s.weight ?? 0;
    const sr = s.reps ?? 0;
    if (sw > sessionPriorMaxWeight) sessionPriorMaxWeight = sw;
    const s1rm = calculateEstimated1RM(sw, sr);
    if (s1rm > sessionPriorMax1RM) sessionPriorMax1RM = s1rm;
    if (sw * sr > sessionPriorMaxSetVol) sessionPriorMaxSetVol = sw * sr;
  }

  // First-ever workout for this exercise with no baseline yet: store baseline silently
  if (!baseline) {
    const now = new Date();
    await PersonalRecord.findOneAndUpdate(
      {
        userId: log.userId,
        exerciseId: exerciseEntry.exerciseId,
        exerciseModel: exerciseEntry.exerciseModel,
      },
      {
        $set: {
          exerciseName: exerciseEntry.exerciseName,
          maxWeight: {
            value: Math.max(w, sessionPriorMaxWeight),
            reps: r,
            logId: log._id,
            achievedAt: now,
          },
          estimated1RM: {
            value: Math.max(set1RM, sessionPriorMax1RM),
            weight: w,
            reps: r,
            logId: log._id,
            achievedAt: now,
          },
          maxSetVolume: {
            value: Math.max(setVol, sessionPriorMaxSetVol),
            weight: w,
            reps: r,
            logId: log._id,
            achievedAt: now,
          },
        },
      },
      { upsert: true, new: true }
    );
    return {
      isPR: false,
      prTypes: [],
      exerciseName: exerciseEntry.exerciseName,
      unit,
    };
  }

  const prevWeight = Math.max(baseline.maxWeight, sessionPriorMaxWeight);
  const prev1RM = Math.max(baseline.estimated1RM, sessionPriorMax1RM);
  const prevSetVol = Math.max(baseline.maxSetVolume, sessionPriorMaxSetVol);

  const prTypes: PRType[] = [];
  const updates: Record<string, unknown> = {
    exerciseName: exerciseEntry.exerciseName,
  };
  const now = new Date();

  if (w > prevWeight && w > 0) {
    prTypes.push("max_weight");
    updates.maxWeight = {
      value: w,
      reps: r,
      logId: log._id,
      achievedAt: now,
    };
  }
  if (set1RM > prev1RM && set1RM > 0) {
    prTypes.push("estimated_1rm");
    updates.estimated1RM = {
      value: set1RM,
      weight: w,
      reps: r,
      logId: log._id,
      achievedAt: now,
    };
  }
  if (setVol > prevSetVol && setVol > 0) {
    prTypes.push("max_set_volume");
    updates.maxSetVolume = {
      value: setVol,
      weight: w,
      reps: r,
      logId: log._id,
      achievedAt: now,
    };
  }

  if (prTypes.length === 0) {
    targetSet.isPR = false;
    targetSet.prTypes = [];
    return {
      isPR: false,
      prTypes: [],
      exerciseName: exerciseEntry.exerciseName,
      unit,
    };
  }

  targetSet.isPR = true;
  targetSet.prTypes = prTypes;

  await PersonalRecord.findOneAndUpdate(
    {
      userId: log.userId,
      exerciseId: exerciseEntry.exerciseId,
      exerciseModel: exerciseEntry.exerciseModel,
    },
    { $set: updates },
    { upsert: true, new: true }
  );

  const primaryPrev = prTypes.includes("max_weight") ? prevWeight : prev1RM;
  const primaryNew = prTypes.includes("max_weight") ? w : set1RM;

  const notification = await Notifications.create({
    from: log.userId,
    to: log.userId,
    type: "pr",
    post: log._id,
    metadata: {
      exerciseId: exerciseEntry.exerciseId,
      exerciseName: exerciseEntry.exerciseName,
      prTypes,
      previousValue: primaryPrev,
      newValue: primaryNew,
      unit,
      message: `New PR on ${exerciseEntry.exerciseName}: ${primaryNew} ${unit} (previous: ${primaryPrev} ${unit})`,
    },
  });

  devLog.exit("detectSingleSetPR", { isPR: true, prTypes });
  return {
    isPR: true,
    prTypes,
    exerciseName: exerciseEntry.exerciseName,
    ...(prTypes.includes("max_weight")
      ? { previousBestWeight: prevWeight, newBestWeight: w }
      : {}),
    ...(prTypes.includes("estimated_1rm")
      ? { previousBest1RM: prev1RM, newBest1RM: set1RM }
      : {}),
    unit,
    notification,
  };
}
