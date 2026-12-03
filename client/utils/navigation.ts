import { router } from "expo-router";

export function safeGoBack(
  fallback: "/(tabs)" | "/(auth)" = "/(tabs)"
): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
