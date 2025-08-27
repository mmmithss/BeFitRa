import { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSignUp } from "@clerk/clerk-expo";

export default function UsernameCheck({ username }: { username: string }) {
  const { isLoaded, signUp } = useSignUp();

  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  // ✅ Only letters, numbers, underscores allowed
  const usernameRegex = /^[a-zA-Z0-9_]+$/;

  useEffect(() => {
    if (!username) {
      setError("");
      return;
    }

    // Step 0: Convert to lowercase always
    const normalizedUsername = username.toLowerCase();

    // Step 1: Regex validation (only letters, numbers, underscores)
    if (!usernameRegex.test(normalizedUsername)) {
      setError("Only lowercase letters, numbers and underscores are allowed.");
      return;
    }

    // Step 2: Check with Clerk if username exists
    const checkUsername = async () => {
      if (!isLoaded) return;
      setChecking(true);
      setError("");

      try {
        // Try creating with Clerk (just like email)
        await signUp.create({ username: normalizedUsername });
        setError(""); // ✅ username is available
      } catch (err: any) {
        if (err.errors?.[0]?.code === "form_identifier_exists") {
          setError("Username already taken. Choose another one.");
        } else {
          setError("Something went wrong. Try again.");
        }
      } finally {
        setChecking(false);
      }
    };

    const delay = setTimeout(checkUsername, 500); // debounce
    return () => clearTimeout(delay);
  }, [username]);

  return (
    <View className="w-full mb-4">
      {checking && (
        <ActivityIndicator color="white" size="small" className="mt-2" />
      )}

      {error ?
        <View className="flex-row items-center mt-2">
          <Ionicons name="close-circle" size={18} color="red" />
          <Text className="text-red-400 ml-2">{error}</Text>
        </View>
      : username && !checking ?
        <View className="flex-row items-center mt-2">
          <Ionicons name="checkmark-circle" size={18} color="limegreen" />
          <Text className="text-green-400 ml-2">Username is available!</Text>
        </View>
      : null}
    </View>
  );
}
