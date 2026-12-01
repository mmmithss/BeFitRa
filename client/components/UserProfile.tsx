import React, { useCallback, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import {
  Flame,
  Globe,
  Lock,
  MenuIcon,
  Plus,
  Ruler,
  Scale,
  Share2,
} from "lucide-react-native";
import { Ionicons } from "@expo/vector-icons";
import { notificationApi, useApiClient, userApi } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import WorkoutTrendChart from "@/components/WorkoutTrendChart";

export default function UserProfile() {
  const api = useApiClient();
  const { currentUser, refreshUser, setCurrentUserState } =
    useWorkoutPreferences();
  const [unreadCount, setUnreadCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!currentUser) {
        refreshUser();
        return;
      }
      notificationApi
        .getNotifications(api, { unreadOnly: true, limit: 1 })
        .then((res) => setUnreadCount(res.data.unreadCount))
        .catch(() => {});
    }, [api, currentUser?._id, refreshUser])
  );

  const toggleMetricsPrivacy = async () => {
    if (!currentUser) return;
    const nextPublic = !currentUser.isBodyMetricsPublic;
    try {
      const res = await userApi.updateProfile(api, {
        isBodyMetricsPublic: nextPublic,
      });
      setCurrentUserState(res.data.user);
    } catch {
      // ignore
    }
  };

  const unitSystem = currentUser?.preferences?.unitSystem ?? "metric";
  const heightUnit = unitSystem === "imperial" ? "in" : "cm";
  const weightUnit = unitSystem === "imperial" ? "lbs" : "kg";
  const isPublic = currentUser?.isBodyMetricsPublic ?? false;

  return (
    <ScrollView
      className="flex-1 w-full bg-black"
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      <View className="p-4">
        {/* Header */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="lock-closed-outline" size={18} color="white" />
            <Text className="ml-1.5 text-xl font-semibold text-white">
              {currentUser?.userName ?? "profile"}
            </Text>
          </View>

          <View className="flex-row items-center gap-4">
            <View className="flex-row items-center gap-1 rounded-full bg-orange-500/20 px-2.5 py-1">
              <Flame size={15} color="#f97316" fill="#f97316" />
              <Text className="text-xs font-bold text-orange-400">
                {currentUser?.streak?.current ?? 0}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/(stack)/notifications")}
              className="relative"
            >
              <Ionicons name="notifications-outline" size={22} color="white" />
              {unreadCount > 0 && (
                <View className="absolute -right-2 -top-1 rounded-full bg-red-500 px-1.5">
                  <Text className="text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push("/(stack)/setup")}>
              <MenuIcon size={22} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Picture & Stats */}
        <View className="mt-6 flex-row items-center justify-between">
          <View className="relative">
            <Image
              source={{
                uri:
                  currentUser?.profilePicture ||
                  "https://placehold.co/200x200/18181b/ffffff?text=BF",
              }}
              className="h-24 w-24 rounded-full bg-neutral-900"
            />
            <TouchableOpacity
              onPress={() => router.push("/(stack)/setup")}
              className="absolute bottom-0 right-0 rounded-full border-2 border-black bg-white p-1"
            >
              <Plus size={14} color="black" />
            </TouchableOpacity>
          </View>

          <View className="ml-6 flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg font-bold text-white">
                {currentUser?.name ?? "Athlete"}
                {currentUser?.age !== undefined ? `, ${currentUser.age}` : ""}
              </Text>
            </View>

            <View className="mt-2.5 flex-row justify-between">
              <View className="flex-1 items-start">
                <Text className="text-lg font-bold text-white">
                  {currentUser?.postsCount ?? 0}
                </Text>
                <Text className="text-xs text-neutral-400">posts</Text>
              </View>
              <View className="flex-1 items-start">
                <Text className="text-lg font-bold text-white">
                  {currentUser?.followers?.length ?? 0}
                </Text>
                <Text className="text-xs text-neutral-400">followers</Text>
              </View>
              <View className="flex-1 items-start">
                <Text className="text-lg font-bold text-white">
                  {currentUser?.following?.length ?? 0}
                </Text>
                <Text className="text-xs text-neutral-400">following</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Dynamic Age & Weekly Goal Bio line */}
        <View className="mt-3 flex-row items-center gap-3">
          <Text className="text-xs text-neutral-400">
            Goal: {currentUser?.preferences?.weeklyGoalDays ?? 4} days/week
          </Text>
          {currentUser?.age !== undefined && (
            <Text className="text-xs text-neutral-400">
              · Age {currentUser.age}
            </Text>
          )}
        </View>

        {/* Split Gradient Height & Weight Card (Private by Default) */}
        <LinearGradient
          colors={["#1e293b", "#0f172a", "#18181b"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 18,
            padding: 14,
            marginTop: 16,
            borderWidth: 1,
            borderColor: "#27272a",
          }}
        >
          <View className="flex-row items-center justify-between pb-3">
            <View className="flex-row items-center gap-1.5">
              {isPublic ? (
                <Globe size={13} color="#34d399" />
              ) : (
                <Lock size={13} color="#fbbf24" />
              )}
              <Text
                className={`text-[11px] font-semibold ${
                  isPublic ? "text-emerald-400" : "text-amber-300"
                }`}
              >
                {isPublic
                  ? "Public body metrics · visible on profile"
                  : "Private information · only visible to you"}
              </Text>
            </View>

            <TouchableOpacity
              onPress={toggleMetricsPrivacy}
              className="rounded-full bg-white/10 px-2.5 py-1"
            >
              <Text className="text-[10px] font-bold text-white">
                {isPublic ? "Make Private" : "Make Public"}
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center">
            {/* Left Half: Height */}
            <View className="flex-1 flex-row items-center gap-3 pr-2">
              <View className="rounded-xl bg-sky-500/20 p-2.5">
                <Ruler size={20} color="#38bdf8" />
              </View>
              <View>
                <Text className="text-[11px] uppercase text-neutral-400">
                  Height
                </Text>
                <Text className="text-lg font-extrabold text-white">
                  {currentUser?.height !== undefined
                    ? `${currentUser.height} ${heightUnit}`
                    : "Not set"}
                </Text>
              </View>
            </View>

            {/* Split Vertical Divider */}
            <View className="mx-2 h-10 w-[1px] bg-neutral-700" />

            {/* Right Half: Weight */}
            <View className="flex-1 flex-row items-center gap-3 pl-2">
              <View className="rounded-xl bg-emerald-500/20 p-2.5">
                <Scale size={20} color="#34d399" />
              </View>
              <View>
                <Text className="text-[11px] uppercase text-neutral-400">
                  Weight
                </Text>
                <Text className="text-lg font-extrabold text-white">
                  {currentUser?.weight !== undefined
                    ? `${currentUser.weight} ${weightUnit}`
                    : "Not set"}
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Action Buttons */}
        <View className="mt-4 flex-row items-center gap-x-3">
          <TouchableOpacity
            onPress={() => router.push("/(stack)/setup")}
            className="flex-1 items-center justify-center rounded-lg bg-neutral-800 py-2.5"
          >
            <Text className="font-semibold text-white">Edit profile</Text>
          </TouchableOpacity>
          <TouchableOpacity className="flex-1 items-center justify-center rounded-lg bg-neutral-800 py-2.5">
            <Text className="font-semibold text-white">Share profile</Text>
          </TouchableOpacity>
          <TouchableOpacity className="items-center justify-center rounded-lg bg-neutral-800 p-2.5">
            <Share2 size={15} color="white" />
          </TouchableOpacity>
        </View>

        {/* 1M-5Y Workout Trend Graph on Profile too */}
        <View className="mt-6">
          <WorkoutTrendChart initialRange="1m" />
        </View>
      </View>
    </ScrollView>
  );
}
