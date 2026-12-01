import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@clerk/clerk-expo";
import { useApiClient, userApi } from "@/utils/api";
import type { RestTimersPreference, UserProfile } from "@/types/api";

interface WorkoutPreferencesContextValue {
  currentUser: UserProfile | null;
  isLoadingUser: boolean;
  restTimers: RestTimersPreference;
  refreshUser: () => Promise<void>;
  setCurrentUserState: (user: UserProfile) => void;
  updateRestTimers: (next: Partial<RestTimersPreference>) => Promise<void>;
}

const DEFAULT_REST_TIMERS: RestTimersPreference = {
  compoundSeconds: 180, // 3 minutes default for compound lifts
  otherSeconds: 120, // 2 minutes default for isolation/other lifts
};

const WorkoutPreferencesContext =
  createContext<WorkoutPreferencesContextValue | null>(null);

export function WorkoutPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSignedIn } = useAuth();
  const api = useApiClient();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(false);
  const [restTimers, setRestTimers] =
    useState<RestTimersPreference>(DEFAULT_REST_TIMERS);

  const applyUser = useCallback((user: UserProfile) => {
    setCurrentUser(user);
    if (user.preferences?.restTimers) {
      setRestTimers({
        compoundSeconds:
          user.preferences.restTimers.compoundSeconds ??
          DEFAULT_REST_TIMERS.compoundSeconds,
        otherSeconds:
          user.preferences.restTimers.otherSeconds ??
          DEFAULT_REST_TIMERS.otherSeconds,
      });
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!isSignedIn) {
      setCurrentUser(null);
      return;
    }
    setIsLoadingUser(true);
    try {
      const res = await userApi.getMe(api);
      applyUser(res.data.user);
    } catch {
      try {
        const synced = await userApi.syncUser(api);
        applyUser(synced.data.user);
      } catch {
        // Ignore transient network failures; UI can retry
      }
    } finally {
      setIsLoadingUser(false);
    }
  }, [api, applyUser, isSignedIn]);

  useEffect(() => {
    if (isSignedIn) {
      refreshUser();
    } else {
      setCurrentUser(null);
      setRestTimers(DEFAULT_REST_TIMERS);
    }
  }, [isSignedIn, refreshUser]);

  const updateRestTimers = useCallback(
    async (next: Partial<RestTimersPreference>) => {
      const merged: RestTimersPreference = {
        compoundSeconds: next.compoundSeconds ?? restTimers.compoundSeconds,
        otherSeconds: next.otherSeconds ?? restTimers.otherSeconds,
      };
      // Keep immediately in memory for zero-latency workout timer usage
      setRestTimers(merged);
      try {
        const res = await userApi.updateProfile(api, {
          preferences: { restTimers: merged },
        });
        applyUser(res.data.user);
      } catch {
        // Keep in-memory preference even if offline
      }
    },
    [api, applyUser, restTimers]
  );

  const value = useMemo(
    () => ({
      currentUser,
      isLoadingUser,
      restTimers,
      refreshUser,
      setCurrentUserState: applyUser,
      updateRestTimers,
    }),
    [
      applyUser,
      currentUser,
      isLoadingUser,
      refreshUser,
      restTimers,
      updateRestTimers,
    ]
  );

  return (
    <WorkoutPreferencesContext.Provider value={value}>
      {children}
    </WorkoutPreferencesContext.Provider>
  );
}

export function useWorkoutPreferences() {
  const ctx = useContext(WorkoutPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useWorkoutPreferences must be used within WorkoutPreferencesProvider"
    );
  }
  return ctx;
}
