import { useState } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons, FontAwesome } from "@expo/vector-icons";

import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router } from "expo-router";
import ScreenHeader from "@/components/ScreenHeader";
import { useSocialAuth } from "@/hooks/useSocialAuth";
import PasswordStrength from "../../components/PasswordStrength";
import EmailCheck from "../../components/EmailCheck";
import { useSignUp } from "@clerk/clerk-expo";
import UsernameCheck from "@/components/UsernameCheck";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [password, setPassword] = useState("");

  const { loading: isLoading, handleSocialAuth } = useSocialAuth();

  const { isLoaded, signUp } = useSignUp();

  const onSignUpPress = async () => {
    if (!isLoaded) return;
    if (!username || !email || !password) {
      alert("All fields are required."); // 👈 you can swap alert with a custom UI
      return;
    }

    console.log(email, password);

    // Start sign-up process using email and password provided
    try {
      await signUp.create({
        emailAddress: email,
        password: password,
        username: username,
      });

      // Send user an email with verification code
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });

      // Navigate to verification screen(otp)
      router.push({
        pathname: "/otp",
        params: { email },
      });
    } catch (err) {
      // See https://clerk.com/docs/custom-flows/error-handling
      // for more info on error handling
      console.error(JSON.stringify(err, null, 2));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#1a1a1a]">
      <ScreenHeader title="Create Account" fallbackRoute="/(auth)" />
      <KeyboardAvoidingView
        className="flex-1 bg-[#1a1a1a]"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <KeyboardAwareScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 16 }}
          enableOnAndroid={true}
          extraScrollHeight={88} // lifts view a bit more when keyboard opens
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 items-center justify-center px-6 py-10">
            {/* Title */}
            <Text className="text-2xl font-bold text-white mb-1">
              Create your account
            </Text>
            <Text className="text-gray-400 mb-6 text-center">
              Welcome! Please fill in the details to get started.
            </Text>
            {/* Social Buttons */}
            <View className="flex-row mb-5 w-full">
              <TouchableOpacity
                className="flex-1 bg-[#2c2c2c] py-3 rounded-xl items-center mr-3"
                disabled={isLoading}
                onPress={() => handleSocialAuth("oauth_apple")}
              >
                {isLoading ?
                  <ActivityIndicator size="small" color="#fff" />
                : <View className="flex-row items-center">
                    <FontAwesome name="apple" size={22} color="white" />
                    <Text className="text-white ml-2">Apple</Text>
                  </View>
                }
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-[#2c2c2c] py-3 rounded-xl items-center"
                disabled={isLoading}
                onPress={() => handleSocialAuth("oauth_google")}
              >
                {isLoading ?
                  <ActivityIndicator size="small" color="#fff" />
                : <View className="flex-row items-center">
                    <Ionicons name="logo-google" size={22} color="white" />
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
            {/* Username */}
            <View className="w-full mb-4">
              <Text className="text-white mb-2">Username</Text>
              <TextInput
                placeholder="Enter username"
                placeholderTextColor="#aaa"
                value={username}
                onChangeText={(text) => {
                  // force lowercase only
                  const lower = text.toLowerCase();
                  // reject special chars except underscore
                  const cleaned = lower.replace(/[^a-z0-9_]/g, "");
                  setUsername(cleaned);
                }}
                autoCapitalize="none" // important: disables auto-capitalization
                className="w-full bg-[#2c2c2c] text-white px-4 py-3 rounded-xl"
              />
            </View>
            <UsernameCheck username={username} />
            {/* Email */}
            <View className="w-full mb-4">
              <Text className="text-white mb-2">Email address</Text>
              <TextInput
                placeholder="Enter email"
                placeholderTextColor="#aaa"
                onChangeText={setEmail}
                value={email}
                keyboardType="email-address"
                className="w-full bg-[#2c2c2c] text-white px-4 py-3 rounded-xl"
              />
            </View>
            <EmailCheck email={email} />
            {/* Password */}
            <View className="w-full mb-2">
              <Text className="text-white mb-2">Password</Text>
              <View className="flex-row items-center bg-[#2c2c2c] rounded-xl px-4">
                <TextInput
                  placeholder="Enter password"
                  placeholderTextColor="#aaa"
                  secureTextEntry={!passwordVisible}
                  onChangeText={setPassword}
                  value={password}
                  className="flex-1 text-white py-3"
                />
                <TouchableOpacity
                  onPress={() => setPasswordVisible(!passwordVisible)}
                >
                  <Ionicons
                    name={passwordVisible ? "eye-off" : "eye"}
                    size={22}
                    color="white"
                  />
                </TouchableOpacity>
              </View>
            </View>
            {/* Password requirement */}
            <PasswordStrength password={password} />
            {/* Continue */}
            <TouchableOpacity
              className="w-full bg-[#6c5ce7] py-4 rounded-xl items-center mb-6"
              onPress={() => {
                onSignUpPress();
              }} // 👈 go to otp.tsx
            >
              <Text className="text-white font-semibold">Continue →</Text>
            </TouchableOpacity>
            {/* Sign In Link */}
            <Link href="/(auth)" asChild>
              <Text className="text-gray-400">
                Already have an account?{" "}
                <Text className="text-blue-400 underline">Sign in</Text>
              </Text>
            </Link>
          </View>
        </KeyboardAwareScrollView>
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
