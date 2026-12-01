import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Calendar, Dumbbell, Play, Plus, Trophy } from "lucide-react-native";
import { routineApi, useApiClient, workoutApi } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import type { Routine, WorkoutLog } from "@/types/api";

export default function Workout() {
  const api = useApiClient();
  const { currentUser } = useWorkoutPreferences();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [recentLogs, setRecentLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    try {
      const [routineRes, logsRes] = await Promise.all([
        routineApi.getRoutines(api),
        workoutApi.getLogs(api, { limit: 10 }),
      ]);
      setRoutines(routineRes.data.routines);
      setRecentLogs(
        logsRes.data.logs.filter((l) => l.status === "completed")
      );
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [api, currentUser?._id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  return (
    <SafeAreaView className="flex-1 bg-black">
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <Text className="text-2xl font-bold text-white">Workouts</Text>
        <Text className="mt-1 text-xs text-neutral-400">
          Start an empty session, launch a routine, or review recent logs
        </Text>

        <View className="mt-4 flex-row gap-3">
          <TouchableOpacity
            onPress={() => router.push("/(stack)/newWorkout")}
            className="flex-1 flex-row items-center justify-center rounded-xl bg-white py-3"
          >
            <Play size={16} color="#000000" fill="#000000" />
            <Text className="ml-1.5 text-sm font-bold text-black">
              Empty Workout
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/(stack)/createRoutine")}
            className="flex-1 flex-row items-center justify-center rounded-xl border border-neutral-700 bg-neutral-900 py-3"
          >
            <Plus size={16} color="#ffffff" />
            <Text className="ml-1.5 text-sm font-bold text-white">
              Make Routine
            </Text>
          </TouchableOpacity>
        </View>

        <Text className="mt-6 text-base font-bold text-white">
          Saved Routines ({routines.length})
        </Text>
        {loading ? (
          <ActivityIndicator className="mt-6" color="#ffffff" />
        ) : routines.length === 0 ? (
          <TouchableOpacity
            onPress={() => router.push("/(stack)/createRoutine")}
            style={{ borderStyle: "dashed" }}
            className="mt-3 items-center rounded-2xl border border-neutral-700 py-8"
          >
            <Text className="text-sm font-semibold text-neutral-300">
              + Make a Routine
            </Text>
          </TouchableOpacity>
        ) : (
          <View className="mt-3 gap-2.5">
            {routines.map((r) => (
              <TouchableOpacity
                key={r._id}
                onPress={() =>
                  router.push({
                    pathname: "/(stack)/newWorkout",
                    params: { routineId: r._id },
                  })
                }
                className="flex-row items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950 p-3.5"
              >
                <View className="flex-1 pr-3">
                  <Text className="text-base font-bold text-white">
                    {r.name}
                  </Text>
                  <Text className="text-xs text-neutral-400">
                    {r.exercises.length} exercises · {r.timesCompleted}x done
                  </Text>
                </View>
                <View className="rounded-full bg-white p-2">
                  <Play size={14} color="#000000" fill="#000000" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text className="mt-7 text-base font-bold text-white">
          Recent Workouts
        </Text>
        {recentLogs.length === 0 ? (
          <Text className="mt-2 text-xs text-neutral-500">
            No completed workouts yet.
          </Text>
        ) : (
          <View className="mt-3 gap-2.5">
            {recentLogs.map((log) => (
              <TouchableOpacity
                key={log._id}
                onPress={() =>
                  router.push({
                    pathname: "/(stack)/workoutSummary",
                    params: { logId: log._id },
                  })
                }
                className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-bold text-white">
                    {log.title}
                  </Text>
                  {log.summary.prsCount > 0 && (
                    <View className="flex-row items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5">
                      <Trophy size={12} color="#f59e0b" />
                      <Text className="text-[11px] font-bold text-amber-400">
                        {log.summary.prsCount} PR
                      </Text>
                    </View>
                  )}
                </View>
                <View className="mt-1.5 flex-row items-center gap-4">
                  <View className="flex-row items-center gap-1">
                    <Calendar size={12} color="#737373" />
                    <Text className="text-xs text-neutral-400">
                      {new Date(log.date).toLocaleDateString()} · {log.duration}m
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Dumbbell size={12} color="#737373" />
                    <Text className="text-xs text-neutral-400">
                      {log.summary.totalVolume} vol · {log.summary.workingSets} sets
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
