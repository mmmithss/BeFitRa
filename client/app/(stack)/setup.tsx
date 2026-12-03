import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { Calendar, Flame, Lock, Ruler, Scale, Timer } from "lucide-react-native";
import { useApiClient, userApi } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import ScreenHeader from "@/components/ScreenHeader";
import { safeGoBack } from "@/utils/navigation";

function computePreviewAge(dob: Date): number {
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export default function SetupScreen() {
  const api = useApiClient();
  const { currentUser, setCurrentUserState } = useWorkoutPreferences();

  const initialDob = currentUser?.dateOfBirth
    ? new Date(currentUser.dateOfBirth)
    : new Date(2002, 0, 1);

  const [weeklyGoalDays, setWeeklyGoalDays] = useState<number>(
    currentUser?.preferences?.weeklyGoalDays ?? 4
  );
  const [dob, setDob] = useState<Date>(initialDob);
  const [dobText, setDobText] = useState<string>(
    initialDob.toISOString().slice(0, 10)
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [unitSystem, setUnitSystem] = useState<"metric" | "imperial">(
    currentUser?.preferences?.unitSystem ?? "metric"
  );
  const [height, setHeight] = useState<string>(
    currentUser?.height ? String(currentUser.height) : ""
  );
  const [weight, setWeight] = useState<string>(
    currentUser?.weight ? String(currentUser.weight) : ""
  );
  const [isBodyMetricsPublic, setIsBodyMetricsPublic] = useState<boolean>(
    currentUser?.isBodyMetricsPublic ?? false
  );
  const [compoundRestMin, setCompoundRestMin] = useState<string>(
    String(
      Math.round(
        (currentUser?.preferences?.restTimers?.compoundSeconds ?? 180) / 60
      )
    )
  );
  const [otherRestMin, setOtherRestMin] = useState<string>(
    String(
      Math.round(
        (currentUser?.preferences?.restTimers?.otherSeconds ?? 120) / 60
      )
    )
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    const parsedDob =
      Platform.OS === "web" ? new Date(`${dobText}T00:00:00Z`) : dob;
    if (Number.isNaN(parsedDob.getTime())) {
      setError("Please enter a valid Date of Birth (YYYY-MM-DD).");
      return;
    }

    const parsedHeight = height.trim() ? Number(height) : undefined;
    const parsedWeight = weight.trim() ? Number(weight) : undefined;
    const compoundSeconds = Math.max(
      15,
      Math.min(600, Math.round((Number(compoundRestMin) || 3) * 60))
    );
    const otherSeconds = Math.max(
      15,
      Math.min(600, Math.round((Number(otherRestMin) || 2) * 60))
    );

    setSaving(true);
    try {
      const res = await userApi.updateProfile(api, {
        dateOfBirth: parsedDob.toISOString(),
        height: parsedHeight,
        weight: parsedWeight,
        isBodyMetricsPublic,
        hasCompletedSetup: true,
        preferences: {
          unitSystem,
          weeklyGoalDays,
          restTimers: {
            compoundSeconds,
            otherSeconds,
          },
        },
      });
      setCurrentUserState(res.data.user);
      if (currentUser?.hasCompletedSetup && router.canGoBack()) {
        safeGoBack("/(tabs)");
      } else {
        router.replace("/(tabs)");
      }
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to save setup. Try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const isEditing = Boolean(currentUser?.hasCompletedSetup);

  return (
    <SafeAreaView className="flex-1 bg-black">
      {(isEditing || router.canGoBack()) && (
        <ScreenHeader
          title={isEditing ? "Edit Profile" : "Setup"}
          fallbackRoute="/(tabs)"
        />
      )}
      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
        <Text className="text-3xl font-bold text-white">
          {isEditing ? "Profile & Training" : "Setup Your Training"}
        </Text>
        <Text className="mt-1 text-sm text-neutral-400">
          Personalize your weekly streak target, dynamic age, private metrics, and rest timers.
        </Text>

        {/* Weekly Workout Days Goal */}
        <View className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
          <View className="flex-row items-center gap-2">
            <Flame size={20} color="#f97316" />
            <Text className="text-base font-semibold text-white">
              Weekly Workout Goal
            </Text>
          </View>
          <Text className="mt-1 text-xs text-neutral-400">
            How many days per week will you work out? Breaking your weekly target or skipping too many days resets your streak to 0.
          </Text>
          <View className="mt-3 flex-row justify-between gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const active = weeklyGoalDays === day;
              return (
                <TouchableOpacity
                  key={day}
                  onPress={() => setWeeklyGoalDays(day)}
                  className={`flex-1 items-center rounded-xl py-2.5 border ${
                    active
                      ? "bg-orange-500 border-orange-400"
                      : "bg-neutral-900 border-neutral-800"
                  }`}
                >
                  <Text
                    className={`font-bold ${active ? "text-black" : "text-white"}`}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text className="mt-2 text-xs text-orange-400">
            Target: {weeklyGoalDays} {weeklyGoalDays === 1 ? "day" : "days"} / week
          </Text>
        </View>

        {/* Date of Birth (Dynamic Age like Bumble/Hinge) */}
        <View className="mt-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Calendar size={18} color="#a855f7" />
              <Text className="text-base font-semibold text-white">
                Date of Birth
              </Text>
            </View>
            <Text className="text-xs font-medium text-purple-400">
              Age shown on profile: {computePreviewAge(Platform.OS === "web" ? new Date(`${dobText}T00:00:00Z`) : dob)}
            </Text>
          </View>
          <Text className="mt-1 text-xs text-neutral-400">
            Your age updates automatically every year — your exact birth date stays private.
          </Text>

          {Platform.OS === "web" ? (
            <TextInput
              value={dobText}
              onChangeText={setDobText}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#737373"
              className="mt-3 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
            />
          ) : (
            <View className="mt-3">
              <TouchableOpacity
                onPress={() => setShowDatePicker(true)}
                className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-3"
              >
                <Text className="text-white">{dob.toDateString()}</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={dob}
                  mode="date"
                  maximumDate={new Date()}
                  display="default"
                  onChange={(_event, selectedDate) => {
                    setShowDatePicker(Platform.OS === "ios");
                    if (selectedDate) setDob(selectedDate);
                  }}
                />
              )}
            </View>
          )}
        </View>

        {/* Height & Weight (Private by Default) */}
        <View className="mt-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-white">
              Body Metrics
            </Text>
            <View className="flex-row rounded-lg bg-neutral-900 p-0.5">
              {(["metric", "imperial"] as const).map((unit) => (
                <TouchableOpacity
                  key={unit}
                  onPress={() => setUnitSystem(unit)}
                  className={`rounded-md px-2.5 py-1 ${
                    unitSystem === unit ? "bg-white" : ""
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      unitSystem === unit ? "text-black" : "text-neutral-400"
                    }`}
                  >
                    {unit === "metric" ? "cm / kg" : "in / lbs"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">
              <View className="mb-1 flex-row items-center gap-1.5">
                <Ruler size={14} color="#38bdf8" />
                <Text className="text-xs text-neutral-400">
                  Height ({unitSystem === "metric" ? "cm" : "in"})
                </Text>
              </View>
              <TextInput
                value={height}
                onChangeText={setHeight}
                keyboardType="numeric"
                placeholder={unitSystem === "metric" ? "175" : "69"}
                placeholderTextColor="#525252"
                className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
              />
            </View>
            <View className="flex-1">
              <View className="mb-1 flex-row items-center gap-1.5">
                <Scale size={14} color="#34d399" />
                <Text className="text-xs text-neutral-400">
                  Weight ({unitSystem === "metric" ? "kg" : "lbs"})
                </Text>
              </View>
              <TextInput
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
                placeholder={unitSystem === "metric" ? "72" : "158"}
                placeholderTextColor="#525252"
                className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
              />
            </View>
          </View>

          <View className="mt-3 flex-row items-center justify-between rounded-xl bg-neutral-900/70 px-3 py-2">
            <View className="flex-row items-center gap-2 flex-1 pr-2">
              <Lock size={15} color="#a3a3a3" />
              <Text className="text-xs text-neutral-300">
                {isBodyMetricsPublic
                  ? "Public: visible on your profile"
                  : "Private: only visible to you"}
              </Text>
            </View>
            <Switch
              value={isBodyMetricsPublic}
              onValueChange={setIsBodyMetricsPublic}
            />
          </View>
        </View>

        {/* Rest Timer Defaults */}
        <View className="mt-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
          <View className="flex-row items-center gap-2">
            <Timer size={18} color="#22d3ee" />
            <Text className="text-base font-semibold text-white">
              Default Rest Timers (Minutes)
            </Text>
          </View>
          <Text className="mt-1 text-xs text-neutral-400">
            Starts automatically after each saved set and rings when done.
          </Text>
          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1 text-xs text-neutral-400">
                Compound (default 3m)
              </Text>
              <TextInput
                value={compoundRestMin}
                onChangeText={setCompoundRestMin}
                keyboardType="numeric"
                className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
              />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-xs text-neutral-400">
                Other / Isolation (default 2m)
              </Text>
              <TextInput
                value={otherRestMin}
                onChangeText={setOtherRestMin}
                keyboardType="numeric"
                className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
              />
            </View>
          </View>
        </View>

        {error && (
          <Text className="mt-3 text-sm text-red-400">{error}</Text>
        )}

        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          className="mt-6 items-center rounded-full bg-white py-3.5"
        >
          {saving ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <Text className="text-base font-bold text-black">
              Save & Continue
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
