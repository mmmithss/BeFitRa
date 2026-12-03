export type UnitSystem = "metric" | "imperial";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type ExerciseCategory = "compound" | "isolation" | "cardio" | "core";
export type SetType = "warmup" | "working" | "drop" | "failure";
export type AnalyticsRange = "1m" | "3m" | "6m" | "1y" | "5y";

export interface RestTimersPreference {
  compoundSeconds: number;
  otherSeconds: number;
}

export interface UserStreak {
  current: number;
  longest: number;
  lastWorkoutDate?: string;
  currentWeekWorkouts: number;
  weekStartDate?: string;
}

export interface UserProfile {
  _id: string;
  userName: string;
  clerkId: string;
  name: string;
  email?: string;
  profilePicture?: string;
  dateOfBirth?: string;
  age?: number;
  gender?: "male" | "female" | "other";
  height?: number;
  weight?: number;
  isBodyMetricsPublic: boolean;
  hasCompletedSetup: boolean;
  postsCount?: number;
  preferences: {
    unitSystem: UnitSystem;
    experienceLevel?: ExperienceLevel;
    weeklyGoalDays: number;
    restTimers: RestTimersPreference;
  };
  streak: UserStreak;
  followers: string[];
  following: string[];
}

export interface Exercise {
  _id: string;
  sourceId?: string;
  name: string;
  slug: string;
  description: string;
  instructions: string[];
  imageUrl: string;
  images?: string[];
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string[];
  category: ExerciseCategory;
  trackingType: string;
  isGymAvailable: boolean;
}

export interface CustomExercise {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  image: string;
  targetMuscles: string[];
  equipment: string[];
  trackingType: string;
  isPublic: boolean;
}

export interface WorkoutSet {
  _id?: string;
  type: SetType;
  weight?: number;
  reps?: number;
  durationSeconds?: number;
  rpe?: number;
  isCompleted: boolean;
  previous?: {
    weight?: number;
    reps?: number;
  };
  isPR?: boolean;
  prTypes?: string[];
}

export interface WorkoutExerciseLog {
  _id?: string;
  exerciseId: string;
  exerciseModel: "Exercise" | "CustomExercise";
  exerciseName: string;
  primaryMuscle?: string;
  category?: ExerciseCategory;
  imageUrl?: string;
  images?: string[];
  notes?: string;
  sets: WorkoutSet[];
}

export interface WorkoutSummary {
  totalVolume: number;
  totalSets: number;
  workingSets: number;
  totalReps: number;
  musclesWorked: string[];
  prsCount: number;
}

export interface WorkoutLog {
  _id: string;
  userId: string;
  routineId?: string;
  title: string;
  status: "in_progress" | "completed";
  duration: number;
  startedAt: string;
  endedAt?: string;
  date: string;
  notes?: string;
  exercises: WorkoutExerciseLog[];
  summary: WorkoutSummary;
  isPosted: boolean;
  postedAt?: string;
  caption?: string;
  photo?: string;
  visibility: "public" | "followers" | "private";
  shareStyle: "strava-overlay" | "instagram-card" | "minimal";
  likes: string[];
  commentsCount: number;
}

export interface SingleSetPRResult {
  isPR: boolean;
  prTypes: string[];
  exerciseName: string;
  previousBestWeight?: number;
  newBestWeight?: number;
  previousBest1RM?: number;
  newBest1RM?: number;
  unit: string;
  notification?: NotificationItem;
}

export interface PRAchievement {
  exerciseId: string;
  exerciseName: string;
  prTypes: string[];
  previousBestWeight?: number;
  newBestWeight?: number;
  previousBest1RM?: number;
  newBest1RM?: number;
  unit: string;
}

export interface RoutineTargetSet {
  type: SetType;
  targetReps?: string;
  suggestedWeight?: number;
  notes?: string;
}

export interface RoutineExercise {
  exerciseId: string;
  exerciseModel: "Exercise" | "CustomExercise";
  exerciseName: string;
  primaryMuscle?: string;
  category?: ExerciseCategory;
  imageUrl?: string;
  images?: string[];
  variation?: string;
  notes?: string;
  targetSets: RoutineTargetSet[];
}

export interface Routine {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  targetMuscles: string[];
  exercises: RoutineExercise[];
  sourceLogId?: string;
  isPublic: boolean;
  timesCompleted: number;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  from:
    | string
    | {
        _id: string;
        userName: string;
        name: string;
        profilePicture?: string;
      };
  to: string;
  type: "follow" | "like" | "comment" | "pr";
  post?: string | null;
  read: boolean;
  metadata?: {
    exerciseId?: string;
    exerciseName?: string;
    prTypes?: string[];
    previousValue?: number;
    newValue?: number;
    unit?: string;
    message?: string;
  };
  createdAt: string;
}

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
