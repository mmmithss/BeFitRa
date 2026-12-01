import React from "react";
import { Text, View } from "react-native";
import { Dumbbell, Flame, Trophy } from "lucide-react-native";
import type { WorkoutLog } from "@/types/api";

interface WorkoutShareStickerProps {
  log: WorkoutLog;
  streakCurrent: number;
  unitLabel: string;
  glassTheme?: "dark" | "light";
}

function getBestSetLabel(
  sets: WorkoutLog["exercises"][number]["sets"],
  unitLabel: string
): { text: string; hasPR: boolean } {
  let bestWeight = -1;
  let bestReps = 0;
  let hasPR = false;

  for (const s of sets) {
    if (s.isCompleted === false) continue;
    if (s.isPR) hasPR = true;
    const w = s.weight ?? 0;
    const r = s.reps ?? 0;
    if (w > bestWeight || (w === bestWeight && r > bestReps)) {
      bestWeight = w;
      bestReps = r;
    }
  }

  if (bestWeight < 0) return { text: "Completed", hasPR };
  return { text: `${bestWeight} ${unitLabel} × ${bestReps}`, hasPR };
}

/**
 * Transparent-background workout summary sticker designed to be captured as a
 * transparent PNG and overlaid onto photos or videos in Instagram Stories,
 * WhatsApp, or video editors. Each section uses a translucent glass box.
 */
export default function WorkoutShareSticker({
  log,
  streakCurrent,
  unitLabel,
  glassTheme = "dark",
}: WorkoutShareStickerProps) {
  const isDark = glassTheme === "dark";
  const boxStyle = {
    backgroundColor: isDark
      ? "rgba(10, 10, 14, 0.64)"
      : "rgba(255, 255, 255, 0.72)",
    borderColor: isDark
      ? "rgba(255, 255, 255, 0.22)"
      : "rgba(15, 23, 42, 0.16)",
    borderWidth: 1,
    borderRadius: 16,
  } as const;

  const titleColor = isDark ? "#ffffff" : "#09090b";
  const subColor = isDark ? "rgba(255,255,255,0.72)" : "rgba(9,9,11,0.68)";

  const maxExercises = 5;
  const visibleExercises = log.exercises.slice(0, maxExercises);
  const remainingCount = Math.max(0, log.exercises.length - maxExercises);

  return (
    <View
      collapsable={false}
      style={{
        backgroundColor: "transparent",
        padding: 12,
        gap: 8,
      }}
    >
      {/* Top Translucent Title & Streak Box */}
      <View
        style={{
          ...boxStyle,
          paddingHorizontal: 14,
          paddingVertical: 12,
        }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            <Text
              style={{ color: "#38bdf8", letterSpacing: 1.5 }}
              className="text-[10px] font-extrabold uppercase"
            >
              BEFITRAA
            </Text>
            <Text
              numberOfLines={1}
              style={{ color: titleColor }}
              className="mt-0.5 text-lg font-extrabold"
            >
              {log.title}
            </Text>
            <Text style={{ color: subColor }} className="text-[11px]">
              {new Date(log.date).toLocaleDateString()} · {log.duration} min
            </Text>
          </View>

          <View
            style={{
              backgroundColor: "rgba(249, 115, 22, 0.22)",
              borderColor: "rgba(249, 115, 22, 0.55)",
              borderWidth: 1,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
            className="flex-row items-center gap-1"
          >
            <Flame size={14} color="#f97316" fill="#f97316" />
            <Text
              style={{ color: isDark ? "#fdba74" : "#c2410c" }}
              className="text-xs font-extrabold"
            >
              {streakCurrent}d
            </Text>
          </View>
        </View>
      </View>

      {/* Translucent Stats Boxes */}
      <View className="flex-row gap-2">
        <View style={{ ...boxStyle, flex: 1, padding: 10 }}>
          <Text style={{ color: subColor }} className="text-[10px] uppercase">
            Volume
          </Text>
          <Text style={{ color: titleColor }} className="text-base font-extrabold">
            {Math.round(log.summary.totalVolume)} {unitLabel}
          </Text>
        </View>
        <View style={{ ...boxStyle, flex: 1, padding: 10 }}>
          <Text style={{ color: subColor }} className="text-[10px] uppercase">
            Sets
          </Text>
          <Text style={{ color: titleColor }} className="text-base font-extrabold">
            {log.summary.workingSets}
          </Text>
        </View>
        <View style={{ ...boxStyle, flex: 1, padding: 10 }}>
          <Text style={{ color: subColor }} className="text-[10px] uppercase">
            PRs
          </Text>
          <View className="flex-row items-center gap-1">
            <Trophy size={13} color="#fbbf24" />
            <Text
              style={{ color: isDark ? "#fcd34d" : "#b45309" }}
              className="text-base font-extrabold"
            >
              {log.summary.prsCount}
            </Text>
          </View>
        </View>
      </View>

      {/* Translucent Exercise Breakdown Boxes */}
      <View style={{ gap: 6 }}>
        {visibleExercises.map((ex, idx) => {
          const best = getBestSetLabel(ex.sets, unitLabel);
          return (
            <View
              key={`${ex.exerciseId}-${idx}`}
              style={{
                ...boxStyle,
                paddingHorizontal: 12,
                paddingVertical: 9,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View className="flex-1 min-w-0 flex-row items-center gap-2 pr-2">
                <Dumbbell size={13} color={isDark ? "#38bdf8" : "#0284c7"} />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{ color: titleColor }}
                  className="flex-1 text-xs font-bold"
                >
                  {ex.exerciseName}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Text style={{ color: subColor }} className="text-xs font-semibold">
                  {ex.sets.filter((s) => s.isCompleted !== false).length}× ·{" "}
                  {best.text}
                </Text>
                {best.hasPR && <Trophy size={12} color="#fbbf24" />}
              </View>
            </View>
          );
        })}

        {remainingCount > 0 && (
          <View
            style={{
              ...boxStyle,
              paddingHorizontal: 12,
              paddingVertical: 6,
              alignItems: "center",
            }}
          >
            <Text style={{ color: subColor }} className="text-[11px] font-semibold">
              +{remainingCount} more exercise{remainingCount > 1 ? "s" : ""}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
