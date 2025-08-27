import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { zxcvbn } from "@zxcvbn-ts/core";

type Props = {
  password: string;
};

export default function PasswordStrength({ password }: Props) {
  const [feedback, setFeedback] = useState<{
    strong: boolean;
    suggestions: string[];
  } | null>(null);

  useEffect(() => {
    const runCheck = async () => {
      if (!password) {
        setFeedback(null);
        return;
      }

      // 1. Check strength
      const { score, feedback } = zxcvbn(password);

      let suggestions = feedback.suggestions || [];
      let strong = score >= 4;

      // 2. Check breaches (HIBP)

      setFeedback({ strong, suggestions });
    };

    runCheck();
  }, [password]);

  if (!feedback) return null;

  return (
    <View className="w-full mb-4">
      {feedback.strong ?
        <View className="flex-row items-center">
          <Ionicons name="checkmark-circle" size={18} color="limegreen" />
          <Text className="text-green-400 ml-2">Strong password!</Text>
        </View>
      : feedback.suggestions.map((s, i) => (
          <View key={i} className="flex-row items-center mb-1">
            <Ionicons name="close-circle" size={18} color="red" />
            <Text className="text-red-400 ml-2">{s}</Text>
          </View>
        ))
      }
    </View>
  );
}
