import { useEffect, useRef } from "react";
import { router } from "expo-router";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";

export const useUserSync = () => {
  const { currentUser } = useWorkoutPreferences();
  const promptedSetupRef = useRef(false);

  useEffect(() => {
    if (
      currentUser &&
      !currentUser.hasCompletedSetup &&
      !promptedSetupRef.current
    ) {
      promptedSetupRef.current = true;
      router.replace("/(stack)/setup");
    }
  }, [currentUser]);

  return null;
};
