import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function Home() {
  return (
    <View className="flex-1 items-center justify-center bg-black">
      <TouchableOpacity className="flex-row items-center rounded-full bg-white px-5 py-3">
        <Ionicons name="play" size={20} color="black" />
        <Text className="ml-2 text-base font-medium text-black">
          Start an Empty Workout
        </Text>
      </TouchableOpacity>
    </View>
  );
}
