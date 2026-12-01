import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import {
  Dumbbell,
  Flame,
  Play,
  Plus,
  Trash2,
} from "lucide-react-native";
import { useUserSync } from "@/hooks/useUserSync";
import { API_BASE_URL, routineApi, useApiClient } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import type { Routine } from "@/types/api";
import axios from "axios";

export default function Home() {
  useUserSync();
  const api = useApiClient();
  const { currentUser, isLoadingUser, refreshUser } = useWorkoutPreferences();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRoutines = useCallback(async () => {
    if (!currentUser) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setLoadError(null);
    try {
      const routineRes = await routineApi.getRoutines(api);
      setRoutines(routineRes.data.routines ?? []);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setRoutines([]);
      } else {
        setLoadError(
          `Could not reach backend (${API_BASE_URL}). Make sure the server is running.`
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [api, currentUser]);

  useFocusEffect(
    useCallback(() => {
      if (currentUser) {
        loadRoutines();
      } else if (!isLoadingUser) {
        setLoading(false);
      }
    }, [currentUser, isLoadingUser, loadRoutines])
  );

  const handleDeleteRoutine = (routine: Routine) => {
    Alert.alert(
      "Delete Routine",
      `Remove "${routine.name}" from your saved routines?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await routineApi.deleteRoutine(api, routine._id);
              setRoutines((prev) => prev.filter((r) => r._id !== routine._id));
            } catch {
              // ignore
            }
          },
        },
      ]
    );
  };

  const streakCount = currentUser?.streak?.current ?? 0;
  const weeklyDone = currentUser?.streak?.currentWeekWorkouts ?? 0;
  const weeklyGoal = currentUser?.preferences?.weeklyGoalDays ?? 4;

  return (
    <SafeAreaView className="flex-1 bg-black">
      <ScrollView
        className="flex-1 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshUser();
              await loadRoutines();
            }}
            tintColor="#ffffff"
          />
        }
      >
        {/* Top Bar with Streak Badge */}
        <View className="flex-row items-center justify-between py-3">
          <View>
            <Text className="text-xs uppercase tracking-widest text-neutral-400">
              BeFitRaa
            </Text>
            <Text className="text-2xl font-bold text-white">
              {currentUser?.name ? `Hey, ${currentUser.name.split(" ")[0]}` : "Ready to Train"}
            </Text>
          </View>

          <View className="flex-row items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/15 px-3.5 py-2">
            <Flame size={20} color="#f97316" fill="#f97316" />
            <View>
              <Text className="text-base font-extrabold leading-none text-orange-400">
                {streakCount}
              </Text>
              <Text className="text-[10px] text-orange-200/80">
                {weeklyDone}/{weeklyGoal} wk
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Start Empty Workout */}
        <TouchableOpacity
          className="mt-2 flex-row items-center justify-center rounded-full bg-white px-5 py-3.5"
          onPress={() => router.push("/(stack)/newWorkout")}
        >
          <Play size={18} color="#000000" fill="#000000" />
          <Text className="ml-2 text-base font-bold text-black">
            Start an Empty Workout
          </Text>
        </TouchableOpacity>

        {/* Routines Header */}
        <View className="mt-7 flex-row items-center justify-between">
          <View>
            <Text className="text-lg font-bold text-white">Your Routines</Text>
            <Text className="text-xs text-neutral-400">
              Set up once — jump straight into logging weights & reps
            </Text>
          </View>
          {routines.length > 0 && (
            <TouchableOpacity
              onPress={() => router.push("/(stack)/createRoutine")}
              className="flex-row items-center gap-1 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1.5"
            >
              <Plus size={14} color="#ffffff" />
              <Text className="text-xs font-semibold text-white">New</Text>
            </TouchableOpacity>
          )}
        </View>

        {loadError && (
          <View className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
            <Text className="text-xs text-amber-200">{loadError}</Text>
            <TouchableOpacity
              onPress={() => {
                setLoading(true);
                refreshUser().then(loadRoutines);
              }}
              className="mt-2 self-start rounded-lg bg-amber-400 px-3 py-1"
            >
              <Text className="text-xs font-bold text-black">Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading || isLoadingUser ? (
          <View className="mt-10 items-center">
            <ActivityIndicator color="#ffffff" />
          </View>
        ) : routines.length === 0 ? (
          /* Dotted-line transparent rounded-corner Make a Routine box */
          <TouchableOpacity
            onPress={() => router.push("/(stack)/createRoutine")}
            activeOpacity={0.75}
            style={{ borderStyle: "dashed" }}
            className="mt-4 items-center justify-center rounded-2xl border-2 border-neutral-600 bg-transparent px-6 py-12"
          >
            <View className="mb-3 rounded-full border border-neutral-700 bg-neutral-900/70 p-3">
              <Plus size={26} color="#ffffff" />
            </View>
            <Text className="text-lg font-bold text-white">No routines yet</Text>
            <Text className="mt-0.5 text-sm font-semibold text-neutral-300">
              Make a Routine
            </Text>
            <Text className="mt-1 text-center text-xs text-neutral-400">
              Save your gym machines & exercises so you never have to re-add them
            </Text>
          </TouchableOpacity>
        ) : (
          <View className="mt-4 gap-4">
            {routines.map((routine) => (
              <View
                key={routine._id}
                className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4"
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-lg font-bold text-white">
                      {routine.name}
                    </Text>
                    {routine.targetMuscles.length > 0 && (
                      <Text className="mt-0.5 text-xs capitalize text-neutral-400">
                        {routine.targetMuscles.join(" · ")}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteRoutine(routine)}
                    className="p-1.5"
                  >
                    <Trash2 size={16} color="#737373" />
                  </TouchableOpacity>
                </View>

                {/* Machine / Exercise summary list with temporary picture or GIF icon */}
                <View className="mt-3 gap-2">
                  {routine.exercises.map((ex, idx) => (
                    <View
                      key={`${ex.exerciseId}-${idx}`}
                      className="flex-row items-center gap-3 rounded-xl bg-neutral-900/80 p-2"
                    >
                      {ex.imageUrl ? (
                        <Image
                          source={{ uri: ex.imageUrl }}
                          style={{ width: 42, height: 42, borderRadius: 10 }}
                          contentFit="cover"
                        />
                      ) : (
                        <View className="h-[42px] w-[42px] items-center justify-center rounded-xl bg-neutral-800">
                          <Dumbbell size={18} color="#a3a3a3" />
                        </View>
                      )}
                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-semibold text-white"
                        >
                          {ex.exerciseName}
                        </Text>
                        <Text className="text-xs text-neutral-400">
                          {ex.targetSets.length}{" "}
                          {ex.targetSets.length === 1 ? "set" : "sets"}
                          {ex.category ? ` · ${ex.category}` : ""}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/(stack)/newWorkout",
                      params: { routineId: routine._id },
                    })
                  }
                  className="mt-4 flex-row items-center justify-center rounded-xl bg-white py-2.5"
                >
                  <Play size={15} color="#000000" fill="#000000" />
                  <Text className="ml-1.5 text-sm font-bold text-black">
                    Start Routine
                  </Text>
                </TouchableOpacity>
              </View>
            ))}

            {/* Secondary dotted box to keep creating routines easily */}
            <TouchableOpacity
              onPress={() => router.push("/(stack)/createRoutine")}
              style={{ borderStyle: "dashed" }}
              className="items-center justify-center rounded-2xl border border-neutral-700 bg-transparent py-4"
            >
              <Text className="text-sm font-semibold text-neutral-300">
                + Make Another Routine
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
