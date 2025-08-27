import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useSocialAuth } from "@/hooks/useSocialAuth";

export default function AuthPage() {
  const { loading: isLoading, handleSocialAuth } = useSocialAuth();
  return (
    <View className="flex-1 items-center justify-center bg-[#1a1a1a] px-6">
      {/* Title */}
      <Text className="text-2xl font-bold text-white mb-1">
        Sign in to My Application
      </Text>
      <Text className="text-gray-400 mb-6">
        Welcome back! Please sign in to continue
      </Text>

      {/* Social Login Buttons */}
      <View className="flex-row flex-column space-x-4 mb-5">
        <TouchableOpacity
          disabled={isLoading} // disable button when loading
          className="flex-1 bg-[#2c2c2c] py-3 rounded-xl items-center mr-3"
          onPress={() => handleSocialAuth("oauth_apple")}
        >
          {isLoading ?
            <ActivityIndicator size="small" color="#fff" />
          : <View className="flex-row items-center">
              <Ionicons name="logo-apple" size={24} color="white" />
              <Text className="text-white ml-2">Apple</Text>
            </View>
          }
        </TouchableOpacity>

        <TouchableOpacity
          disabled={isLoading}
          className="flex-1 bg-[#2c2c2c] py-3 rounded-xl items-center"
          onPress={() => handleSocialAuth("oauth_google")}
        >
          {isLoading ?
            <ActivityIndicator size="small" color="#fff" />
          : <View className="flex-row items-center">
              <Ionicons name="logo-google" size={24} color="white" />
              <Text className="text-white ml-2">Google</Text>
            </View>
          }
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View className="flex-row items-center mb-5 w-full">
        <View className="flex-1 h-[1px] bg-gray-600" />
        <Text className="px-3 text-gray-400">or</Text>
        <View className="flex-1 h-[1px] bg-gray-600" />
      </View>

      {/* Email Input */}
      <View className="w-full mb-4">
        <Text className="text-white mb-2">Email address or username</Text>
        <TextInput
          placeholder="Enter email or username"
          placeholderTextColor="#aaa"
          className="w-full bg-[#2c2c2c] text-white px-4 py-3 rounded-xl"
        />
      </View>

      {/* Continue Button */}
      <TouchableOpacity className="w-full bg-[#6c5ce7] py-4 rounded-xl items-center mb-6">
        <Text className="text-white font-semibold">Continue →</Text>
      </TouchableOpacity>

      {/* Sign Up Link */}
      <Link href="/(auth)/signup" asChild>
        <Text className="text-gray-400">
          Don’t have an account? <Text className="text-blue-400">Sign up</Text>
        </Text>
      </Link>
    </View>
  );
}
