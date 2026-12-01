import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { ArrowLeft, Bell, Heart, MessageCircle, Trophy, UserPlus } from "lucide-react-native";
import { notificationApi, useApiClient } from "@/utils/api";
import type { NotificationItem } from "@/types/api";

export default function NotificationsScreen() {
  const api = useApiClient();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await notificationApi.getNotifications(api, { limit: 40 });
      setItems(res.data.notifications);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [api]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead(api);
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore
    }
  };

  const renderIcon = (type: NotificationItem["type"]) => {
    if (type === "pr") return <Trophy size={18} color="#fbbf24" />;
    if (type === "like") return <Heart size={18} color="#f43f5e" />;
    if (type === "comment") return <MessageCircle size={18} color="#38bdf8" />;
    if (type === "follow") return <UserPlus size={18} color="#a855f7" />;
    return <Bell size={18} color="#ffffff" />;
  };

  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-row items-center justify-between border-b border-neutral-900 px-4 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <ArrowLeft size={22} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-white">Notifications</Text>
        <TouchableOpacity onPress={handleMarkAllRead}>
          <Text className="text-xs font-semibold text-cyan-400">
            Mark all read
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator className="mt-10" color="#ffffff" />
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Bell size={32} color="#525252" />
          <Text className="mt-3 text-sm text-neutral-400">
            No notifications yet. Hit a PR to see alerts here!
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-3">
          {items.map((item) => {
            const fromUser =
              typeof item.from === "object" && item.from !== null
                ? item.from.name || item.from.userName
                : "Someone";
            const description =
              item.type === "pr"
                ? item.metadata?.message ||
                  `New PR on ${item.metadata?.exerciseName ?? "exercise"}!`
                : item.type === "follow"
                  ? `${fromUser} started following you`
                  : item.type === "like"
                    ? `${fromUser} liked your workout`
                    : `${fromUser} commented on your workout`;

            return (
              <TouchableOpacity
                key={item._id}
                onPress={async () => {
                  if (!item.read) {
                    await notificationApi.markRead(api, item._id).catch(() => {});
                    setItems((prev) =>
                      prev.map((n) =>
                        n._id === item._id ? { ...n, read: true } : n
                      )
                    );
                  }
                }}
                className={`mb-2.5 flex-row items-center gap-3 rounded-xl border p-3.5 ${
                  item.read
                    ? "border-neutral-900 bg-neutral-950"
                    : "border-amber-500/30 bg-neutral-900"
                }`}
              >
                <View className="rounded-full bg-neutral-800 p-2">
                  {renderIcon(item.type)}
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-medium text-white">
                    {description}
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-neutral-500">
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
