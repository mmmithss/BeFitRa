import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import { TrendingUp } from "lucide-react-native";
import { useApiClient, workoutApi } from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import type { AnalyticsRange, WorkoutAnalyticsResponse } from "@/types/api";

const RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: "1m", label: "1M" },
  { key: "3m", label: "3M" },
  { key: "6m", label: "6M" },
  { key: "1y", label: "1Y" },
  { key: "5y", label: "5Y" },
];

export default function WorkoutTrendChart({
  initialRange = "1m",
}: {
  initialRange?: AnalyticsRange;
}) {
  const api = useApiClient();
  const { currentUser } = useWorkoutPreferences();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<AnalyticsRange>(initialRange);
  const [analytics, setAnalytics] = useState<WorkoutAnalyticsResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailed(false);
    try {
      const res = await workoutApi.getAnalytics(api, range);
      setAnalytics(res.data.analytics);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [api, currentUser?._id, range]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const chartWidth = Math.max(260, Math.min(width - 64, 520));
  const chartHeight = 160;
  const padX = 12;
  const padY = 16;

  const series = analytics?.series ?? [];
  const maxVol = Math.max(1, ...series.map((b) => b.totalVolume));

  const points = series.map((bucket, i) => {
    const x =
      series.length <= 1
        ? chartWidth / 2
        : padX + (i / (series.length - 1)) * (chartWidth - padX * 2);
    const y =
      chartHeight -
      padY -
      (bucket.totalVolume / maxVol) * (chartHeight - padY * 2);
    return { x, y, bucket };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1]!.x.toFixed(1)} ${(
          chartHeight - padY
        ).toFixed(1)} L ${points[0]!.x.toFixed(1)} ${(
          chartHeight - padY
        ).toFixed(1)} Z`
      : "";

  return (
    <View className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <TrendingUp size={18} color="#22d3ee" />
          <Text className="text-base font-bold text-white">
            Workout Trend
          </Text>
        </View>
        <View className="flex-row gap-1 rounded-lg bg-neutral-900 p-0.5">
          {RANGES.map((r) => {
            const active = range === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                onPress={() => setRange(r.key)}
                className={`rounded-md px-2 py-1 ${active ? "bg-cyan-500" : ""}`}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    active ? "text-black" : "text-neutral-400"
                  }`}
                >
                  {r.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View className="h-[180px] items-center justify-center">
          <ActivityIndicator color="#22d3ee" />
        </View>
      ) : failed || !analytics ? (
        <View className="mt-4 items-start gap-2">
          <Text className="text-xs text-neutral-400">
            Unable to load workout analytics right now.
          </Text>
          <TouchableOpacity
            onPress={fetchAnalytics}
            className="rounded-lg bg-neutral-800 px-3 py-1.5"
          >
            <Text className="text-xs font-semibold text-white">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text className="mt-2 text-xs leading-5 text-neutral-300">
            {analytics.trendDescription}
          </Text>

          {/* SVG Area + Line Chart */}
          <View className="mt-3 items-center">
            <Svg width={chartWidth} height={chartHeight}>
              <Defs>
                <LinearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#22d3ee" stopOpacity="0.45" />
                  <Stop offset="1" stopColor="#22d3ee" stopOpacity="0.02" />
                </LinearGradient>
              </Defs>

              {/* Baseline & Midline */}
              <Line
                x1={padX}
                y1={chartHeight - padY}
                x2={chartWidth - padX}
                y2={chartHeight - padY}
                stroke="#262626"
                strokeWidth="1"
              />
              <Line
                x1={padX}
                y1={chartHeight / 2}
                x2={chartWidth - padX}
                y2={chartHeight / 2}
                stroke="#1f2937"
                strokeDasharray="4 4"
                strokeWidth="1"
              />

              {areaPath !== "" && <Path d={areaPath} fill="url(#volGrad)" />}
              {linePath !== "" && (
                <Path
                  d={linePath}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                />
              )}

              {points
                .filter((p) => p.bucket.totalVolume > 0)
                .map((p) => (
                  <Circle
                    key={p.bucket.key}
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill="#ffffff"
                    stroke="#22d3ee"
                    strokeWidth={1.5}
                  />
                ))}
            </Svg>

            <View className="mt-1 w-full flex-row justify-between px-2">
              <Text className="text-[10px] text-neutral-500">
                {series[0]?.label ?? ""}
              </Text>
              <Text className="text-[10px] text-neutral-500">
                Peak: {Math.round(maxVol)} vol
              </Text>
              <Text className="text-[10px] text-neutral-500">
                {series[series.length - 1]?.label ?? ""}
              </Text>
            </View>
          </View>

          {/* Descriptive Summary Grid */}
          <View className="mt-4 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-neutral-900 p-2.5">
              <Text className="text-[10px] uppercase text-neutral-400">
                Workouts
              </Text>
              <Text className="mt-0.5 text-base font-bold text-white">
                {analytics.totals.totalWorkouts}
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-neutral-900 p-2.5">
              <Text className="text-[10px] uppercase text-neutral-400">
                Total Vol
              </Text>
              <Text className="mt-0.5 text-base font-bold text-white">
                {Math.round(analytics.totals.totalVolume)}
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-neutral-900 p-2.5">
              <Text className="text-[10px] uppercase text-neutral-400">
                Avg Min
              </Text>
              <Text className="mt-0.5 text-base font-bold text-white">
                {analytics.totals.avgDurationMinutes}m
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-neutral-900 p-2.5">
              <Text className="text-[10px] uppercase text-neutral-400">
                PRs
              </Text>
              <Text className="mt-0.5 text-base font-bold text-amber-400">
                {analytics.totals.totalPRs}
              </Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}
