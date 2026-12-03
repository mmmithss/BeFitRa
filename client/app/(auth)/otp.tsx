import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useSignUp } from "@clerk/clerk-expo";
import ScreenHeader from "@/components/ScreenHeader";
import { safeGoBack } from "@/utils/navigation";

export default function VerifyEmail() {
  const { email } = useLocalSearchParams();

  const [code, setCode] = useState(""); // ✅ single state, not array
  const { setActive, isLoaded, signUp } = useSignUp();

  // Handle submission of verification form
  const onVerifyPress = async () => {
    if (!isLoaded) return;

    if (!code || code.length < 6) {
      console.error("Please enter full 6-digit code");
      return;
    }

    try {
      const signUpAttempt = await signUp.attemptEmailAddressVerification({
        code,
      });

      if (signUpAttempt.status === "complete") {
        await setActive({ session: signUpAttempt.createdSessionId });
        router.replace("/");
      } else {
        console.error(JSON.stringify(signUpAttempt, null, 2));
      }
    } catch (err) {
      console.error(JSON.stringify(err, null, 2));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#1a1a1a]">
      <ScreenHeader title="Verify Email" fallbackRoute="/(auth)" />
      <View className="flex-1 bg-[#1a1a1a] justify-center px-6">
      {/* Title */}
      <Text className="text-white text-2xl font-bold text-center mb-2">
        Verify your email
      </Text>
      <Text className="text-gray-400 text-center mb-6">
        Enter the verification code sent to your email
      </Text>

      {/* Email */}
      <View className="flex-row justify-center items-center mb-6">
        <Text className="text-gray-300">{email}</Text>
        <TouchableOpacity
          onPress={() => safeGoBack("/(auth)")}
        >
          <Text className="text-blue-400 ml-2 underline">✎</Text>
        </TouchableOpacity>
      </View>

      {/* OTP Input (Single Box) */}
      <View className="mb-6">
        <TextInput
          value={code}
          onChangeText={setCode}
          maxLength={6}
          keyboardType="numeric"
          className="w-64 h-12 border border-gray-600 rounded-lg text-white text-center text-lg tracking-[8px]"
        />
      </View>

      {/* Resend */}
      <TouchableOpacity className="mb-6">
        <Text className="text-gray-400 text-center">
          Didn’t receive a code?{" "}
          <Text className="text-blue-400">Resend (20)</Text>
        </Text>
      </TouchableOpacity>

      {/* Continue Button */}
      <TouchableOpacity
        className="bg-purple-600 py-3 rounded-xl items-center"
        onPress={onVerifyPress}
      >
        <Text className="text-white font-semibold">Continue ➝</Text>
      </TouchableOpacity>
    </View>
    </SafeAreaView>
  );
}
