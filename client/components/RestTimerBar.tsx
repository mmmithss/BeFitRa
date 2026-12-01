import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Text,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { Timer } from "lucide-react-native";

interface RestTimerBarProps {
  remaining: number;
  total: number;
  category: "compound" | "other";
  exerciseName: string;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Builds a counter-clockwise rounded-rect path starting from Top-Left,
 * going Down to Bottom-Left -> Right to Bottom-Right -> Up to Top-Right -> Back to Top-Left.
 */
function buildCounterClockwiseRectPath(
  width: number,
  height: number,
  strokeWidth: number,
  cornerRadius: number
): { d: string; perimeter: number } {
  const pad = strokeWidth / 2;
  const w = Math.max(0, width - strokeWidth);
  const h = Math.max(0, height - strokeWidth);
  const r = Math.min(cornerRadius, w / 2, h / 2);

  const d = [
    `M ${pad} ${pad + r}`,
    `L ${pad} ${pad + h - r}`,
    `A ${r} ${r} 0 0 0 ${pad + r} ${pad + h}`,
    `L ${pad + w - r} ${pad + h}`,
    `A ${r} ${r} 0 0 0 ${pad + w} ${pad + h - r}`,
    `L ${pad + w} ${pad + r}`,
    `A ${r} ${r} 0 0 0 ${pad + w - r} ${pad}`,
    `L ${pad + r} ${pad}`,
    `A ${r} ${r} 0 0 0 ${pad} ${pad + r}`,
    "Z",
  ].join(" ");

  const perimeter =
    2 * Math.max(0, w - 2 * r) +
    2 * Math.max(0, h - 2 * r) +
    2 * Math.PI * r;

  return { d, perimeter };
}

export default function RestTimerBar({
  remaining,
  total,
  category,
  exerciseName,
  onAdjust,
  onSkip,
}: RestTimerBarProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const isUrgent = remaining > 0 && remaining <= 10;
  const progress =
    total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;

  useEffect(() => {
    if (!isUrgent) {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.035,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [isUrgent, pulseAnim]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) {
      setSize({ width, height });
    }
  };

  const strokeWidth = 3;
  const cornerRadius = 18;
  const activeColor = isUrgent ? "#facc15" : "#38bdf8";
  const { d, perimeter } =
    size.width > 0 && size.height > 0
      ? buildCounterClockwiseRectPath(
          size.width,
          size.height,
          strokeWidth,
          cornerRadius
        )
      : { d: "", perimeter: 0 };

  // Negative dashoffset erases from the path start (Top-Left -> Bottom-Left -> Bottom-Right -> Top-Right)
  const dashOffset = -perimeter * (1 - progress);

  return (
    <Animated.View
      onLayout={handleLayout}
      style={{
        transform: [{ scale: pulseAnim }],
        borderRadius: cornerRadius,
      }}
      className="absolute bottom-4 left-4 right-4 overflow-hidden bg-neutral-950 shadow-lg"
    >
      {/* Visual SVG Border Countdown Progress */}
      {d !== "" && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10,
          }}
        >
          <Svg width={size.width} height={size.height}>
            <Path
              d={d}
              fill="none"
              stroke="#262626"
              strokeWidth={strokeWidth}
            />
            <Path
              d={d}
              fill="none"
              stroke={activeColor}
              strokeWidth={strokeWidth}
              strokeDasharray={[perimeter, perimeter]}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
            />
          </Svg>
        </View>
      )}

      {/* Content */}
      <View className="px-4 py-3.5">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 min-w-0 flex-row items-center gap-2.5">
            <Timer size={20} color={activeColor} />
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className={`text-xl font-extrabold ${
                isUrgent ? "text-yellow-400" : "text-white"
              }`}
            >
              {formatClock(remaining)}
            </Text>
            <View className="flex-1 min-w-0">
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                className="text-xs font-medium text-neutral-300"
              >
                {exerciseName}
              </Text>
              <Text className="text-[10px] capitalize text-neutral-500">
                {category} rest
              </Text>
            </View>
          </View>
        </View>

        {/* Evenly aligned control buttons */}
        <View className="mt-3 flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => onAdjust(-15)}
            className={`h-9 flex-1 items-center justify-center rounded-xl border ${
              isUrgent
                ? "border-yellow-400/50 bg-yellow-400/15"
                : "border-neutral-800 bg-neutral-900"
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                isUrgent ? "text-yellow-300" : "text-white"
              }`}
            >
              -15s
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onAdjust(15)}
            className={`h-9 flex-1 items-center justify-center rounded-xl border ${
              isUrgent
                ? "border-yellow-400/50 bg-yellow-400/15"
                : "border-neutral-800 bg-neutral-900"
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                isUrgent ? "text-yellow-300" : "text-white"
              }`}
            >
              +15s
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onSkip}
            className={`h-9 flex-1 items-center justify-center rounded-xl ${
              isUrgent ? "bg-yellow-400" : "bg-sky-400"
            }`}
          >
            <Text className="text-xs font-extrabold text-black">Skip</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}
