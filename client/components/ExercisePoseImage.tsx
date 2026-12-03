import React, { useEffect, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";

interface ExercisePoseImageProps {
  imageUrl?: string;
  images?: string[];
  size?: number;
  borderRadius?: number;
  autoAnimate?: boolean;
  tapToFlip?: boolean;
}

/**
 * Renders yuhonas/free-exercise-db start & peak exercise images.
 * Supports tap-to-flip or lightweight 2-frame pose animation without GIF RAM overhead.
 */
export default function ExercisePoseImage({
  imageUrl,
  images,
  size = 46,
  borderRadius = 10,
  autoAnimate = false,
  tapToFlip = true,
}: ExercisePoseImageProps) {
  const frames =
    images && images.length > 0 ? images : imageUrl ? [imageUrl] : [];
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    if (!autoAnimate || frames.length <= 1) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 1000);
    return () => clearInterval(timer);
  }, [autoAnimate, frames.length]);

  if (frames.length === 0) {
    return (
      <View
        style={{ width: size, height: size, borderRadius }}
        className="items-center justify-center bg-neutral-800"
      >
        <MaterialCommunityIcons
          name="dumbbell"
          size={Math.round(size * 0.45)}
          color="#a3a3a3"
        />
      </View>
    );
  }

  const currentUri = frames[frameIndex % frames.length]!;
  const content = (
    <Image
      source={{ uri: currentUri }}
      style={{ width: size, height: size, borderRadius }}
      contentFit="cover"
      cachePolicy="memory-disk"
    />
  );

  if (!tapToFlip || frames.length <= 1 || autoAnimate) {
    return content;
  }

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => setFrameIndex((prev) => (prev + 1) % frames.length)}
    >
      {content}
    </TouchableOpacity>
  );
}
