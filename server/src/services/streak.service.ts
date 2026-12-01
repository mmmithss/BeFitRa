import type { IUserDocument, IUserStreak } from "../models/User.js";
import { devLog } from "../utils/devLogger.js";

const MS_PER_DAY = 86_400_000;

function toUTCDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      MS_PER_DAY
  );
}

/**
 * Returns the Monday 00:00:00 UTC of the week containing `date`.
 */
export function getWeekStartUTC(date: Date): Date {
  const day = date.getUTCDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + diffToMonday
    )
  );
}

/**
 * Computes whether a user's streak is broken based on:
 * 1) Consecutive missed days exceeding allowed rest days (at least 3-day skip guard for >=5 day goals, or 7 - weeklyGoalDays).
 * 2) Failing to meet `weeklyGoalDays` in a completed past calendar week.
 */
export function evaluateUserStreak(
  user: Pick<IUserDocument, "streak" | "preferences">,
  now: Date = new Date()
): IUserStreak {
  const weeklyGoalDays = user.preferences?.weeklyGoalDays ?? 4;
  const streak = user.streak ?? {
    current: 0,
    longest: 0,
    currentWeekWorkouts: 0,
  };

  if (!streak.lastWorkoutDate || streak.current === 0) {
    return {
      current: 0,
      longest: streak.longest ?? 0,
      lastWorkoutDate: streak.lastWorkoutDate,
      currentWeekWorkouts: streak.currentWeekWorkouts ?? 0,
      weekStartDate: streak.weekStartDate,
    };
  }

  const lastDate = new Date(streak.lastWorkoutDate);
  const dayDiff = toUTCDayNumber(now) - toUTCDayNumber(lastDate);
  const missedDays = Math.max(0, dayDiff - 1);

  // Max consecutive rest days allowed: e.g. goal=5 -> 2 rest days (3 skipped days breaks),
  // goal=4 -> 3 rest days, goal=3 -> 4 rest days, capped to at least 2 rest days (so 3 continuous skips breaks >=5/wk goals).
  const allowedRestDays = Math.max(2, 7 - weeklyGoalDays);
  if (missedDays > allowedRestDays) {
    return {
      current: 0,
      longest: streak.longest ?? 0,
      lastWorkoutDate: streak.lastWorkoutDate,
      currentWeekWorkouts: 0,
      weekStartDate: getWeekStartUTC(now),
    };
  }

  // Check if one or more full calendar weeks passed between weekStartDate and now
  const currentWeekStart = getWeekStartUTC(now);
  const storedWeekStart = streak.weekStartDate
    ? getWeekStartUTC(new Date(streak.weekStartDate))
    : getWeekStartUTC(lastDate);
  const weeksElapsed = Math.round(
    (currentWeekStart.getTime() - storedWeekStart.getTime()) / (7 * MS_PER_DAY)
  );

  if (weeksElapsed > 1) {
    // Skipped an entire week completely
    return {
      current: 0,
      longest: streak.longest ?? 0,
      lastWorkoutDate: streak.lastWorkoutDate,
      currentWeekWorkouts: 0,
      weekStartDate: currentWeekStart,
    };
  }

  if (weeksElapsed === 1) {
    const prevWeekWorkouts = streak.currentWeekWorkouts ?? 0;
    if (prevWeekWorkouts < weeklyGoalDays) {
      return {
        current: 0,
        longest: streak.longest ?? 0,
        lastWorkoutDate: streak.lastWorkoutDate,
        currentWeekWorkouts: 0,
        weekStartDate: currentWeekStart,
      };
    }
    return {
      current: streak.current,
      longest: streak.longest ?? 0,
      lastWorkoutDate: streak.lastWorkoutDate,
      currentWeekWorkouts: 0,
      weekStartDate: currentWeekStart,
    };
  }

  return {
    current: streak.current,
    longest: streak.longest ?? 0,
    lastWorkoutDate: streak.lastWorkoutDate,
    currentWeekWorkouts: streak.currentWeekWorkouts ?? 0,
    weekStartDate: storedWeekStart,
  };
}

/**
 * Updates and persists the user's streak when a workout is completed.
 */
export async function recordWorkoutInStreak(
  user: IUserDocument,
  workoutDate: Date = new Date()
): Promise<IUserStreak> {
  devLog.enter("recordWorkoutInStreak", { userId: user._id.toString() });

  const evaluated = evaluateUserStreak(user, workoutDate);
  const currentWeekStart = getWeekStartUTC(workoutDate);
  const lastDate = evaluated.lastWorkoutDate
    ? new Date(evaluated.lastWorkoutDate)
    : null;

  const isSameDay =
    lastDate !== null &&
    toUTCDayNumber(lastDate) === toUTCDayNumber(workoutDate);

  let nextCurrent = evaluated.current;
  let nextWeekWorkouts = evaluated.currentWeekWorkouts;

  if (evaluated.current === 0) {
    nextCurrent = 1;
    nextWeekWorkouts = 1;
  } else if (!isSameDay) {
    nextCurrent = evaluated.current + 1;
    nextWeekWorkouts = evaluated.currentWeekWorkouts + 1;
  }

  const nextLongest = Math.max(evaluated.longest, nextCurrent);

  user.streak = {
    current: nextCurrent,
    longest: nextLongest,
    lastWorkoutDate: workoutDate,
    currentWeekWorkouts: nextWeekWorkouts,
    weekStartDate: currentWeekStart,
  };
  await user.save();

  devLog.exit("recordWorkoutInStreak", {
    current: nextCurrent,
    longest: nextLongest,
  });
  return user.streak;
}
