import { useAuth } from "@clerk/clerk-expo";
import axios, { type AxiosInstance } from "axios";
import { Platform } from "react-native";
import type {
  AnalyticsRange,
  CustomExercise,
  Exercise,
  NotificationItem,
  PRAchievement,
  Routine,
  SetType,
  SingleSetPRResult,
  UserProfile,
  UserStreak,
  WorkoutAnalyticsResponse,
  WorkoutLog,
} from "@/types/api";

const DEFAULT_API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ && Platform.OS === "web"
    ? "http://localhost:5000/api"
    : "https://be-fit-ra-9alw.vercel.app/api");

export const createApiClient = (
  getToken: () => Promise<string | null>
): AxiosInstance => {
  const api = axios.create({
    baseURL: DEFAULT_API_BASE_URL,
    timeout: 15000,
  });

  api.interceptors.request.use(async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return api;
};

export const useApiClient = (): AxiosInstance => {
  const { getToken } = useAuth();
  return createApiClient(getToken);
};

export const userApi = {
  syncUser: (api: AxiosInstance) =>
    api.post<{ success: boolean; user: UserProfile; message: string }>(
      "/users/sync"
    ),
  getMe: (api: AxiosInstance) =>
    api.get<{ success: boolean; user: UserProfile }>("/users/me"),
  getProfile: (api: AxiosInstance, userName: string) =>
    api.get<{ success: boolean; user: UserProfile }>(
      `/users/profile/${encodeURIComponent(userName)}`
    ),
  updateProfile: (
    api: AxiosInstance,
    payload: {
      name?: string;
      userName?: string;
      dateOfBirth?: string;
      gender?: "male" | "female" | "other";
      height?: number;
      weight?: number;
      isBodyMetricsPublic?: boolean;
      hasCompletedSetup?: boolean;
      preferences?: {
        unitSystem?: "metric" | "imperial";
        experienceLevel?: "beginner" | "intermediate" | "advanced";
        weeklyGoalDays?: number;
        restTimers?: {
          compoundSeconds?: number;
          otherSeconds?: number;
        };
      };
    }
  ) =>
    api.put<{ success: boolean; user: UserProfile; message: string }>(
      "/users/profile",
      payload
    ),
};

export const exerciseApi = {
  getExercises: (
    api: AxiosInstance,
    params?: {
      muscle?: string;
      equipment?: string;
      category?: string;
      search?: string;
      includeCustom?: boolean;
      page?: number;
      limit?: number;
    }
  ) =>
    api.get<{
      success: boolean;
      exercises: Exercise[];
      customExercises: CustomExercise[];
    }>("/exercises", { params }),
};

export const workoutApi = {
  getLogs: (api: AxiosInstance, params?: { page?: number; limit?: number }) =>
    api.get<{ success: boolean; logs: WorkoutLog[] }>("/workouts/logs", {
      params,
    }),
  getLogById: (api: AxiosInstance, logId: string) =>
    api.get<{ success: boolean; log: WorkoutLog }>(`/workouts/logs/${logId}`),
  start: (api: AxiosInstance, payload?: { title?: string; notes?: string }) =>
    api.post<{ success: boolean; log: WorkoutLog }>(
      "/workouts/start",
      payload ?? {}
    ),
  startFromRoutine: (api: AxiosInstance, routineId: string) =>
    api.post<{ success: boolean; log: WorkoutLog }>(
      `/workouts/start-from-routine/${routineId}`
    ),
  addExercise: (
    api: AxiosInstance,
    logId: string,
    payload: {
      exerciseId: string;
      exerciseModel?: "Exercise" | "CustomExercise";
      sets?: Array<{
        type: SetType;
        weight?: number;
        reps?: number;
        isCompleted: boolean;
      }>;
    }
  ) =>
    api.post<{ success: boolean; log: WorkoutLog }>(
      `/workouts/logs/${logId}/exercises`,
      payload
    ),
  deleteExercise: (
    api: AxiosInstance,
    logId: string,
    exerciseEntryId: string
  ) =>
    api.delete<{ success: boolean; log: WorkoutLog }>(
      `/workouts/logs/${logId}/exercises/${exerciseEntryId}`
    ),
  addSet: (
    api: AxiosInstance,
    logId: string,
    exerciseEntryId: string,
    payload: {
      type?: SetType;
      weight?: number;
      reps?: number;
      isCompleted?: boolean;
    }
  ) =>
    api.post<{
      success: boolean;
      log: WorkoutLog;
      setPR: SingleSetPRResult;
    }>(
      `/workouts/logs/${logId}/exercises/${exerciseEntryId}/sets`,
      payload
    ),
  updateSet: (
    api: AxiosInstance,
    logId: string,
    exerciseEntryId: string,
    setId: string,
    payload: {
      type?: SetType;
      weight?: number;
      reps?: number;
      isCompleted?: boolean;
    }
  ) =>
    api.patch<{
      success: boolean;
      log: WorkoutLog;
      setPR: SingleSetPRResult;
    }>(
      `/workouts/logs/${logId}/exercises/${exerciseEntryId}/sets/${setId}`,
      payload
    ),
  deleteSet: (
    api: AxiosInstance,
    logId: string,
    exerciseEntryId: string,
    setId: string
  ) =>
    api.delete<{ success: boolean; log: WorkoutLog }>(
      `/workouts/logs/${logId}/exercises/${exerciseEntryId}/sets/${setId}`
    ),
  finish: (
    api: AxiosInstance,
    logId: string,
    payload?: { title?: string; duration?: number; notes?: string }
  ) =>
    api.patch<{
      success: boolean;
      log: WorkoutLog;
      prsAchieved: PRAchievement[];
      notifications: NotificationItem[];
      streak: UserStreak;
    }>(`/workouts/logs/${logId}/finish`, payload ?? {}),
  getAnalytics: (api: AxiosInstance, range: AnalyticsRange = "1m") =>
    api.get<{ success: boolean; analytics: WorkoutAnalyticsResponse }>(
      "/workouts/analytics",
      { params: { range } }
    ),
  shareWorkout: (
    api: AxiosInstance,
    logId: string,
    payload: {
      caption?: string;
      photo?: string;
      visibility?: "public" | "followers" | "private";
      shareStyle?: "strava-overlay" | "instagram-card" | "minimal";
    }
  ) =>
    api.post<{ success: boolean; log: WorkoutLog }>(
      `/workouts/logs/${logId}/share`,
      payload
    ),
};

export const routineApi = {
  getRoutines: (api: AxiosInstance) =>
    api.get<{ success: boolean; routines: Routine[] }>("/routines"),
  createRoutine: (
    api: AxiosInstance,
    payload: {
      name: string;
      description?: string;
      isPublic?: boolean;
      exercises: Array<{
        exerciseId: string;
        exerciseModel?: "Exercise" | "CustomExercise";
        targetSets: Array<{
          type: SetType;
          targetReps?: string;
          suggestedWeight?: number;
        }>;
      }>;
    }
  ) => api.post<{ success: boolean; routine: Routine }>("/routines", payload),
  createFromLog: (
    api: AxiosInstance,
    logId: string,
    payload?: { name?: string; description?: string; isPublic?: boolean }
  ) =>
    api.post<{ success: boolean; routine: Routine }>(
      `/routines/from-log/${logId}`,
      payload ?? {}
    ),
  deleteRoutine: (api: AxiosInstance, routineId: string) =>
    api.delete<{ success: boolean }>(`/routines/${routineId}`),
};

export const notificationApi = {
  getNotifications: (
    api: AxiosInstance,
    params?: { unreadOnly?: boolean; page?: number; limit?: number }
  ) =>
    api.get<{
      success: boolean;
      notifications: NotificationItem[];
      unreadCount: number;
    }>("/notifications", { params }),
  markRead: (api: AxiosInstance, id: string) =>
    api.patch<{ success: boolean }>(`/notifications/${id}/read`),
  markAllRead: (api: AxiosInstance) =>
    api.patch<{ success: boolean; modifiedCount: number }>(
      "/notifications/read-all"
    ),
};
