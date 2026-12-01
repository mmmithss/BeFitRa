import type { Types } from "mongoose";
import WorkoutLog from "../models/WorkoutLog.js";
import { devLog } from "../utils/devLogger.js";

export type AnalyticsRange = "1m" | "3m" | "6m" | "1y" | "5y";

export interface AnalyticsBucket {
  key: string;
  label: string;
  date: string;
  totalVolume: number;
  workoutsCount: number;
  durationMinutes: number;
  prsCount: number;
}

export interface WorkoutAnalyticsResponse {
  range: AnalyticsRange;
  granularity: "day" | "week" | "month";
  series: AnalyticsBucket[];
  totals: {
    totalWorkouts: number;
    totalVolume: number;
    totalDurationMinutes: number;
    avgDurationMinutes: number;
    totalPRs: number;
    volumeChangePct: number | null;
    topMuscle: string | null;
  };
  trendDescription: string;
}

const RANGE_DAYS: Record<AnalyticsRange, number> = {
  "1m": 30,
  "3m": 90,
  "6m": 180,
  "1y": 365,
  "5y": 365 * 5,
};

function getGranularity(range: AnalyticsRange): "day" | "week" | "month" {
  if (range === "1m") return "day";
  if (range === "5y") return "month";
  return "week";
}

function getBucketKeyAndLabel(
  date: Date,
  granularity: "day" | "week" | "month"
): { key: string; label: string; isoDate: string } {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");

  if (granularity === "day") {
    return {
      key: `${y}-${m}-${d}`,
      label: `${m}/${d}`,
      isoDate: `${y}-${m}-${d}`,
    };
  }

  if (granularity === "month") {
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return {
      key: `${y}-${m}`,
      label: `${monthNames[date.getUTCMonth()]} '${String(y).slice(-2)}`,
      isoDate: `${y}-${m}-01`,
    };
  }

  // Week bucket: Monday of that week
  const day = date.getUTCDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(
    Date.UTC(y, date.getUTCMonth(), date.getUTCDate() + diffToMon)
  );
  const wy = mon.getUTCFullYear();
  const wm = String(mon.getUTCMonth() + 1).padStart(2, "0");
  const wd = String(mon.getUTCDate()).padStart(2, "0");
  return {
    key: `${wy}-${wm}-${wd}`,
    label: `${wm}/${wd}`,
    isoDate: `${wy}-${wm}-${wd}`,
  };
}

export async function getWorkoutAnalytics(
  userId: Types.ObjectId,
  range: AnalyticsRange = "1m",
  now: Date = new Date()
): Promise<WorkoutAnalyticsResponse> {
  devLog.enter("getWorkoutAnalytics", { userId: userId.toString(), range });

  const days = RANGE_DAYS[range];
  const granularity = getGranularity(range);

  const endDate = new Date(now);
  const startDate = new Date(now.getTime() - days * 86_400_000);
  const prevStartDate = new Date(startDate.getTime() - days * 86_400_000);

  const [currentLogs, previousLogs] = await Promise.all([
    WorkoutLog.find({
      userId,
      status: "completed",
      date: { $gte: startDate, $lte: endDate },
    })
      .select("date duration summary")
      .sort({ date: 1 }),
    WorkoutLog.find({
      userId,
      status: "completed",
      date: { $gte: prevStartDate, $lt: startDate },
    }).select("summary.totalVolume"),
  ]);

  const bucketMap = new Map<string, AnalyticsBucket>();

  // Pre-seed buckets for 1m daily trend so the chart shows a continuous 30-day timeline
  if (granularity === "day") {
    for (let i = days - 1; i >= 0; i--) {
      const dt = new Date(endDate.getTime() - i * 86_400_000);
      const { key, label, isoDate } = getBucketKeyAndLabel(dt, "day");
      bucketMap.set(key, {
        key,
        label,
        date: isoDate,
        totalVolume: 0,
        workoutsCount: 0,
        durationMinutes: 0,
        prsCount: 0,
      });
    }
  }

  let totalVolume = 0;
  let totalDurationMinutes = 0;
  let totalPRs = 0;
  const muscleFreq = new Map<string, number>();

  for (const log of currentLogs) {
    const logDate = new Date(log.date);
    const { key, label, isoDate } = getBucketKeyAndLabel(logDate, granularity);
    const vol = log.summary?.totalVolume ?? 0;
    const dur = log.duration ?? 0;
    const prs = log.summary?.prsCount ?? 0;

    totalVolume += vol;
    totalDurationMinutes += dur;
    totalPRs += prs;

    for (const m of log.summary?.musclesWorked ?? []) {
      muscleFreq.set(m, (muscleFreq.get(m) ?? 0) + 1);
    }

    const existing = bucketMap.get(key) ?? {
      key,
      label,
      date: isoDate,
      totalVolume: 0,
      workoutsCount: 0,
      durationMinutes: 0,
      prsCount: 0,
    };

    existing.totalVolume = Math.round((existing.totalVolume + vol) * 100) / 100;
    existing.workoutsCount += 1;
    existing.durationMinutes += dur;
    existing.prsCount += prs;
    bucketMap.set(key, existing);
  }

  const prevVolume = previousLogs.reduce(
    (sum, l) => sum + (l.summary?.totalVolume ?? 0),
    0
  );
  const volumeChangePct =
    prevVolume > 0
      ? Math.round(((totalVolume - prevVolume) / prevVolume) * 100)
      : null;

  let topMuscle: string | null = null;
  let topMuscleCount = 0;
  for (const [muscle, count] of muscleFreq.entries()) {
    if (count > topMuscleCount) {
      topMuscle = muscle;
      topMuscleCount = count;
    }
  }

  const totalWorkouts = currentLogs.length;
  const avgDurationMinutes =
    totalWorkouts > 0 ? Math.round(totalDurationMinutes / totalWorkouts) : 0;

  const series = Array.from(bucketMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  const rangeLabel =
    range === "1m"
      ? "last 30 days"
      : range === "3m"
        ? "last 3 months"
        : range === "6m"
          ? "last 6 months"
          : range === "1y"
            ? "last 1 year"
            : "last 5 years";

  let trendDescription = `No workouts logged in the ${rangeLabel} yet. Complete a session to see your trend!`;
  if (totalWorkouts > 0) {
    const changePart =
      volumeChangePct === null
        ? ""
        : volumeChangePct >= 0
          ? ` Volume is up ${volumeChangePct}% vs the prior period.`
          : ` Volume is down ${Math.abs(volumeChangePct)}% vs the prior period.`;
    const musclePart = topMuscle ? ` Most trained: ${topMuscle}.` : "";
    const prPart = totalPRs > 0 ? ` ${totalPRs} PR${totalPRs > 1 ? "s" : ""} hit.` : "";
    trendDescription = `You logged ${totalWorkouts} workout${totalWorkouts > 1 ? "s" : ""} (${Math.round(totalVolume)} total volume) over the ${rangeLabel}.${changePart}${prPart}${musclePart}`;
  }

  devLog.exit("getWorkoutAnalytics", { totalWorkouts, totalVolume });
  return {
    range,
    granularity,
    series,
    totals: {
      totalWorkouts,
      totalVolume: Math.round(totalVolume * 100) / 100,
      totalDurationMinutes,
      avgDurationMinutes,
      totalPRs,
      volumeChangePct,
      topMuscle,
    },
    trendDescription,
  };
}
