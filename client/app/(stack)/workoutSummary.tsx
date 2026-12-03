import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ViewShot, { type ViewShotRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { router, useLocalSearchParams } from "expo-router";
import {
  CheckCircle2,
  Flame,
  Layers,
  Send,
  Share2,
  Trophy,
} from "lucide-react-native";
import { useApiClient, workoutApi } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import WorkoutTrendChart from "@/components/WorkoutTrendChart";
import WorkoutShareSticker from "@/components/WorkoutShareSticker";
import ScreenHeader from "@/components/ScreenHeader";
import { safeGoBack } from "@/utils/navigation";
import type { WorkoutLog } from "@/types/api";

export default function WorkoutSummaryScreen() {
  const api = useApiClient();
  const { logId } = useLocalSearchParams<{ logId: string }>();
  const { currentUser } = useWorkoutPreferences();

  const stickerRef = useRef<ViewShotRef>(null);

  const [log, setLog] = useState<WorkoutLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [caption, setCaption] = useState("");
  const [sharingToApps, setSharingToApps] = useState(false);
  const [postingFeed, setPostingFeed] = useState(false);
  const [sharedToFeed, setSharedToFeed] = useState(false);
  const [glassTheme, setGlassTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (!logId) return;
    workoutApi
      .getLogById(api, String(logId))
      .then((res) => {
        setLog(res.data.log);
        setSharedToFeed(res.data.log.isPosted);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [api, logId]);

  const unitLabel =
    currentUser?.preferences?.unitSystem === "imperial" ? "lbs" : "kg";
  const streakCount = currentUser?.streak?.current ?? 1;

  const handleShareStickerToApps = async () => {
    if (!log || !stickerRef.current) return;
    setSharingToApps(true);
    try {
      const captured = await stickerRef.current.capture();
      if (Platform.OS === "web") {
        const link = document.createElement("a");
        link.href = captured;
        link.download = `befitraa-${log.title.toLowerCase().replace(/\s+/g, "-")}.png`;
        link.click();
        return;
      }

      const canShareFiles = await Sharing.isAvailableAsync();
      if (canShareFiles) {
        await Sharing.shareAsync(captured, {
          mimeType: "image/png",
          dialogTitle: "Share Workout Sticker (Instagram, WhatsApp, ...)",
          UTI: "public.png",
        });
      } else {
        await Share.share({
          message: `${log.title} · ${log.duration}m · ${Math.round(log.summary.totalVolume)} ${unitLabel} · ${log.summary.workingSets} sets`,
        });
      }
    } catch {
      Alert.alert(
        "Share Error",
        "Could not generate the transparent workout sticker."
      );
    } finally {
      setSharingToApps(false);
    }
  };

  const handlePostToFeed = async () => {
    if (!log) return;
    setPostingFeed(true);
    try {
      await workoutApi.shareWorkout(api, log._id, {
        caption: caption.trim() || `Completed ${log.title}!`,
        visibility: "public",
        shareStyle: "strava-overlay",
      });
      setSharedToFeed(true);
    } catch {
      Alert.alert("Error", "Could not post workout to feed.");
    } finally {
      setPostingFeed(false);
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
      <ScreenHeader title="Workout Summary" fallbackRoute="/(tabs)" />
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
              {streakCount} Day Streak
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

        {/* Transparent Overlay Sticker Builder (Instagram / WhatsApp / Video Overlay) */}
        {log && (
          <View className="mt-5 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Layers size={17} color="#38bdf8" />
                <Text className="text-sm font-bold text-white">
                  Story Overlay Sticker (Transparent PNG)
                </Text>
              </View>
              <View className="flex-row rounded-lg bg-neutral-900 p-0.5">
                {(["dark", "light"] as const).map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setGlassTheme(mode)}
                    className={`rounded-md px-2 py-1 ${
                      glassTheme === mode ? "bg-white" : ""
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold capitalize ${
                        glassTheme === mode ? "text-black" : "text-neutral-400"
                      }`}
                    >
                      {mode}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <Text className="mt-1 text-xs text-neutral-400">
              Transparent background with translucent workout boxes — share to Instagram Stories, WhatsApp, or place over any photo/video.
            </Text>

            {/* Preview Canvas (checkerboard-tinted backdrop outside ViewShot so captured PNG stays transparent) */}
            <View
              style={{
                backgroundColor: "#1f2937",
                borderRadius: 16,
                marginTop: 12,
                borderWidth: 1,
                borderColor: "#374151",
                overflow: "hidden",
              }}
            >
              <ViewShot
                ref={stickerRef}
                options={{
                  format: "png",
                  quality: 1,
                  result: Platform.OS === "web" ? "data-uri" : "tmpfile",
                }}
                style={{ backgroundColor: "transparent" }}
              >
                <WorkoutShareSticker
                  log={log}
                  streakCurrent={streakCount}
                  unitLabel={unitLabel}
                  glassTheme={glassTheme}
                />
              </ViewShot>
            </View>

            {/* Native Share Sheet Button -> Instagram, WhatsApp, Messages, etc. */}
            <TouchableOpacity
              onPress={handleShareStickerToApps}
              disabled={sharingToApps}
              className="mt-3 flex-row items-center justify-center rounded-xl bg-sky-400 py-3"
            >
              <Share2 size={16} color="#000000" />
              <Text className="ml-2 text-sm font-extrabold text-black">
                {sharingToApps
                  ? "Generating Transparent PNG..."
                  : "Share Sticker to Instagram / WhatsApp"}
              </Text>
            </TouchableOpacity>

            {/* Secondary In-App Feed Post */}
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="Optional caption for BeFitRaa feed..."
              placeholderTextColor="#525252"
              className="mt-3 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-sm text-white"
            />
            <TouchableOpacity
              onPress={handlePostToFeed}
              disabled={postingFeed || sharedToFeed}
              className={`mt-2.5 flex-row items-center justify-center rounded-xl py-2.5 ${
                sharedToFeed ? "bg-neutral-800" : "border border-neutral-700 bg-neutral-900"
              }`}
            >
              <Send size={14} color={sharedToFeed ? "#737373" : "#ffffff"} />
              <Text
                className={`ml-2 text-xs font-bold ${
                  sharedToFeed ? "text-neutral-400" : "text-white"
                }`}
              >
                {sharedToFeed
                  ? "Posted to BeFitRaa Feed"
                  : postingFeed
                    ? "Posting..."
                    : "Also Post to BeFitRaa Feed"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Last 1 Month Graphical Trend Summary */}
        <View className="mt-5">
          <WorkoutTrendChart initialRange="1m" />
        </View>

        <TouchableOpacity
          onPress={() => safeGoBack("/(tabs)")}
          className="mt-6 items-center rounded-full bg-white py-3.5"
        >
          <Text className="text-base font-bold text-black">Done</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
