import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { safeGoBack } from "@/utils/navigation";

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  fallbackRoute?: "/(tabs)" | "/(auth)";
  rightSlot?: React.ReactNode;
}

/**
 * Reusable iOS-friendly stack header with a 44x44 minimum touch target back button.
 */
export default function ScreenHeader({
  title,
  onBack,
  fallbackRoute = "/(tabs)",
  rightSlot,
}: ScreenHeaderProps) {
  return (
    <View className="flex-row items-center justify-between border-b border-neutral-900 px-3 py-2.5">
      <TouchableOpacity
        onPress={onBack ?? (() => safeGoBack(fallbackRoute))}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="h-11 w-11 items-center justify-center rounded-full"
      >
        <ChevronLeft size={26} color="#ffffff" />
      </TouchableOpacity>

      <Text
        numberOfLines={1}
        className="flex-1 text-center text-lg font-bold text-white"
      >
        {title}
      </Text>

      <View className="min-w-[44px] items-end justify-center">
        {rightSlot ?? null}
      </View>
    </View>
  );
}
