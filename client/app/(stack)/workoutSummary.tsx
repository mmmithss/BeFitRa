import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import {
  CheckCircle2,
  Flame,
  Share2,
  Trophy,
} from "lucide-react-native";
import { useApiClient, workoutApi } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import WorkoutTrendChart from "@/components/WorkoutTrendChart";
import type { WorkoutLog } from "@/types/api";

export default function WorkoutSummaryScreen() {
  const api = useApiClient();
  const { logId } = useLocalSearchParams<{ logId: string }>();
  const { currentUser } = useWorkoutPreferences();

  const [log, setLog] = useState<WorkoutLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [caption, setCaption] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (!logId) return;
    workoutApi
      .getLogById(api, String(logId))
      .then((res) => {
        setLog(res.data.log);
        setShared(res.data.log.isPosted);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [api, logId]);

  const handleShare = async () => {
    if (!log) return;
    setSharing(true);
    try {
      await workoutApi.shareWorkout(api, log._id, {
        caption: caption.trim() || `Completed ${log.title}!`,
        visibility: "public",
        shareStyle: "strava-overlay",
      });
      setShared(true);
      Alert.alert("Shared!", "Your workout summary card is now posted.");
    } catch {
      Alert.alert("Error", "Could not share workout.");
    } finally {
      setSharing(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#ffffff" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-black">
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View className="items-center py-4">
          <CheckCircle2 size={44} color="#10b981" />
          <Text className="mt-2 text-2xl font-bold text-white">
            Workout Saved!
          </Text>
          <Text className="mt-0.5 text-sm text-neutral-400">
            {log?.title ?? "Gym Workout"} · {log?.duration ?? 0} min
          </Text>

          <View className="mt-3 flex-row items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/15 px-4 py-1.5">
            <Flame size={16} color="#f97316" fill="#f97316" />
            <Text className="text-sm font-bold text-orange-400">
              {currentUser?.streak?.current ?? 1} Day Streak
            </Text>
          </View>
        </View>

        {/* Session Stats */}
        {log && (
          <View className="mt-2 flex-row gap-2.5">
            <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5">
              <Text className="text-xs text-neutral-400">Volume</Text>
              <Text className="mt-1 text-xl font-extrabold text-white">
                {log.summary.totalVolume}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5">
              <Text className="text-xs text-neutral-400">Working Sets</Text>
              <Text className="mt-1 text-xl font-extrabold text-white">
                {log.summary.workingSets}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5">
              <Text className="text-xs text-neutral-400">PRs Hit</Text>
              <View className="mt-1 flex-row items-center gap-1">
                <Trophy size={16} color="#fbbf24" />
                <Text className="text-xl font-extrabold text-amber-400">
                  {log.summary.prsCount}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Last 1 Month Graphical Trend Summary */}
        <View className="mt-5">
          <WorkoutTrendChart initialRange="1m" />
        </View>

        {/* Quick Share Card Box */}
        {log && (
          <View className="mt-5 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
            <Text className="text-sm font-bold text-white">
              Share Workout Card
            </Text>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="Add a caption for your feed..."
              placeholderTextColor="#525252"
              className="mt-2 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-sm text-white"
            />
            <TouchableOpacity
              onPress={handleShare}
              disabled={sharing || shared}
              className={`mt-3 flex-row items-center justify-center rounded-xl py-2.5 ${
                shared ? "bg-neutral-800" : "bg-white"
              }`}
            >
              <Share2 size={15} color={shared ? "#a3a3a3" : "#000000"} />
              <Text
                className={`ml-2 text-sm font-bold ${
                  shared ? "text-neutral-400" : "text-black"
                }`}
              >
                {shared ? "Shared to Feed" : sharing ? "Sharing..." : "Post Summary Card"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          onPress={() => router.replace("/(tabs)")}
          className="mt-6 items-center rounded-full bg-white py-3.5"
        >
          <Text className="text-base font-bold text-black">Done</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
