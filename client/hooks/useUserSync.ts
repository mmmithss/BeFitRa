import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-expo";
import { router } from "expo-router";
import { useApiClient, userApi } from "../utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";

export const useUserSync = () => {
  const { isSignedIn } = useAuth();
  const api = useApiClient();
  const { setCurrentUserState } = useWorkoutPreferences();

  const syncUserMutation = useMutation({
    mutationFn: () => userApi.syncUser(api),
    onSuccess: (response) => {
      const syncedUser = response.data.user;
      setCurrentUserState(syncedUser);
      if (!syncedUser.hasCompletedSetup) {
        router.replace("/(stack)/setup");
      }
    },
    onError: (error) => console.error("User sync failed:", error),
  });

  useEffect(() => {
    if (isSignedIn && !syncUserMutation.data && !syncUserMutation.isPending) {
      syncUserMutation.mutate();
    }
  }, [isSignedIn]);

  return null;
};
