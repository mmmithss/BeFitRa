import { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSignUp } from "@clerk/clerk-expo";

type Props = {
  email: string;
};

export default function EmailCheck({ email }: Props) {
  const { isLoaded, signUp } = useSignUp();
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  useEffect(() => {
    if (!email) {
      setError("");
      return;
    }

    // Step 1: Regex check
    if (!emailRegex.test(email)) {
      setError("Enter a valid email");
      return;
    }

    // Step 2: Check uniqueness with Clerk
    const checkEmail = async () => {
      if (!isLoaded) return;
      setChecking(true);
      setError("");

      try {
        await signUp.create({ emailAddress: email });
        setError(""); // email is valid + available
      } catch (err: any) {
        if (err.errors?.[0]?.code === "form_identifier_exists") {
          setError("Email already registered with us. Use another email.");
        } else {
          setError("Something went wrong. Try again.");
        }
      } finally {
        setChecking(false);
      }
    };

    const delay = setTimeout(checkEmail, 600); // debounce
    return () => clearTimeout(delay);
  }, [email]);

  return (
    <View className="w-full mb-4">
      {checking ?
        <View className="flex-row items-center">
          <ActivityIndicator size="small" color="white" />
          <Text className="text-gray-400 ml-2">Checking email...</Text>
        </View>
      : error ?
        <View className="flex-row items-center">
          <Ionicons name="close-circle" size={18} color="red" />
          <Text className="text-red-400 ml-2">{error}</Text>
        </View>
      : email ?
        <View className="flex-row items-center">
          <Ionicons name="checkmark-circle" size={18} color="limegreen" />
          <Text className="text-green-400 ml-2">Email looks good!</Text>
        </View>
      : null}
    </View>
  );
}
