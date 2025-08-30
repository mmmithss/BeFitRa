import { View } from "react-native";
import UserProfile from "../../components/UserProfile";

export default function You() {
  return (
    <View className="flex-1 w-full h-full items-start pt-12 bg-black">
      <View className="flex-1 p-3 w-full">
        <UserProfile />
      </View>
    </View>
  );
}
