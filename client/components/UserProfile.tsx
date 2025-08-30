import { View, Text, Image, TouchableOpacity } from "react-native";
import { LockIcon, MenuIcon, Plus, Share2 } from "lucide-react-native"; // icons
import { Ionicons } from "@expo/vector-icons"; // for lock icon

export default function UserProfile() {
  return (
    <View className="flex-1 w-full bg-black p-4">
      {/* --- Header --- */}
      <View className="flex-row items-center justify-between">
        {/* Username with lock + dropdown */}
        <View className="flex-row items-center">
          <Ionicons name="lock-closed-outline" size={18} color="white" />
          <Text className="ml-1 text-2xl font-semibold text-white">
            m_th_lesh
          </Text>
          <Text className="ml-1 text-white">▼</Text>
        </View>

        {/* Right icons (notifications, add, menu) */}
        <View className="flex-row items-center space-x-4">
          <View className="relative">
            <Ionicons name="notifications-outline" size={22} color="white" />
            <View className="absolute -right-2 -top-1 rounded-full bg-red-500 px-1">
              <Text className="text-xs text-white">9+</Text>
            </View>
          </View>
          <MenuIcon size={24} color="white" />
        </View>
      </View>

      {/* --- Profile Section --- */}
      <View className="mt-6 flex-row items-center justify-between ">
        {/* Profile Picture */}
        <View className="relative ">
          <Image
            source={{
              uri: "https://img.clerk.com/eyJ0eXBlIjoiZGVmYXVsdCIsImlpZCI6Imluc18zMUhuWXBWNFVTQ3dvNzFCN0s4ZWNPWXZPNWIiLCJyaWQiOiJ1c2VyXzMxczl1SVJyT29GMFNLM3lNeG80UnBnZEtyZiJ9",
            }}
            className="h-24 w-24 m-4 bg-black rounded-full"
          />
          <View className="absolute bottom-4 right-4 rounded-full bg-white p-1 border-2 border-black">
            <Plus size={16} color="black" />
          </View>
        </View>

        {/* Right side (Name + Stats) */}
        <View className="flex-1 ml-6">
          {/* Name */}
          <Text className="text-base font-semibold text-white">Mithilesh</Text>

          {/* Stats spread across */}
          <View className="flex-row justify-between mt-2">
            <View className="items-start flex-1">
              <Text className="text-lg font-bold text-white">3</Text>
              <Text className="text-gray-400">posts</Text>
            </View>
            <View className="items-start flex-1">
              <Text className="text-lg font-bold text-white">144</Text>
              <Text className="text-gray-400">followers</Text>
            </View>
            <View className="items-start flex-1">
              <Text className="text-lg font-bold text-white">201</Text>
              <Text className="text-gray-400">following</Text>
            </View>
          </View>
        </View>
      </View>

      {/* --- Name & Username --- */}
      <View>
        {/* bio */}
        <Text className="text-gray-400">22</Text>
      </View>

      {/* --- Buttons --- */}
      <View className="mt-4 flex-row items-center gap-x-3">
        <TouchableOpacity className="flex-1 items-center justify-center rounded-lg bg-neutral-800 py-2">
          <Text className="font-semibold text-white">Edit profile</Text>
        </TouchableOpacity>
        <TouchableOpacity className="flex-1 items-center justify-center rounded-lg bg-neutral-800 py-2">
          <Text className="font-semibold text-white">Share profile</Text>
        </TouchableOpacity>
        <TouchableOpacity className="items-center justify-center rounded-lg bg-neutral-800 p-2">
          <Share2 size={15} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
}
