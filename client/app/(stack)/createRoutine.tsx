import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArrowLeft, Check, Plus, Search, Trash2, X } from "lucide-react-native";
import { exerciseApi, routineApi, useApiClient } from "@/utils/api";
import type { Exercise, SetType } from "@/types/api";

interface DraftRoutineExercise {
  exercise: Exercise;
  setsCount: number;
  targetReps: string;
  suggestedWeight: string;
}

export default function CreateRoutineScreen() {
  const api = useApiClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<DraftRoutineExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catalog, setCatalog] = useState<Exercise[]>([]);
  const [search, setSearch] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadExercises = async (queryText: string) => {
    setLoadingCatalog(true);
    try {
      const res = await exerciseApi.getExercises(api, {
        search: queryText || undefined,
        limit: 60,
      });
      setCatalog(res.data.exercises);
    } catch {
      // ignore
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    if (pickerOpen) {
      loadExercises(search);
    }
  }, [pickerOpen, search]);

  const addExercise = (ex: Exercise) => {
    if (selected.some((item) => item.exercise._id === ex._id)) {
      setPickerOpen(false);
      return;
    }
    setSelected((prev) => [
      ...prev,
      {
        exercise: ex,
        setsCount: 3,
        targetReps: "8-12",
        suggestedWeight: "",
      },
    ]);
    setPickerOpen(false);
  };

  const handleSave = async () => {
    setError(null);
    if (!name.trim()) {
      setError("Please give your routine a name.");
      return;
    }
    if (selected.length === 0) {
      setError("Add at least one gym exercise to this routine.");
      return;
    }

    setSaving(true);
    try {
      await routineApi.createRoutine(api, {
        name: name.trim(),
        description: description.trim() || undefined,
        exercises: selected.map((item) => ({
          exerciseId: item.exercise._id,
          exerciseModel: "Exercise",
          targetSets: Array.from({ length: Math.max(1, item.setsCount) }).map(
            () => ({
              type: "working" as SetType,
              targetReps: item.targetReps || undefined,
              suggestedWeight: item.suggestedWeight
                ? Number(item.suggestedWeight)
                : undefined,
            })
          ),
        })),
      });
      router.back();
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to save routine. Try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-row items-center justify-between border-b border-neutral-900 px-4 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <ArrowLeft size={22} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-white">Make a Routine</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          className="rounded-full bg-white px-4 py-1.5"
        >
          {saving ? (
            <ActivityIndicator size="small" color="#000000" />
          ) : (
            <Text className="text-sm font-bold text-black">Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
        <Text className="text-xs font-semibold uppercase text-neutral-400">
          Routine Name
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Push Day, Upper Body, Leg Machine Day"
          placeholderTextColor="#525252"
          className="mt-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-3 text-base text-white"
        />

        <Text className="mt-4 text-xs font-semibold uppercase text-neutral-400">
          Notes (optional)
        </Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Focus on controlled eccentric..."
          placeholderTextColor="#525252"
          className="mt-1.5 rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-3 text-sm text-white"
        />

        <View className="mt-6 flex-row items-center justify-between">
          <Text className="text-base font-bold text-white">
            Exercises ({selected.length})
          </Text>
          <TouchableOpacity
            onPress={() => setPickerOpen(true)}
            className="flex-row items-center gap-1 rounded-full bg-white px-3.5 py-1.5"
          >
            <Plus size={15} color="#000000" />
            <Text className="text-xs font-bold text-black">Add Exercise</Text>
          </TouchableOpacity>
        </View>

        {selected.length === 0 ? (
          <TouchableOpacity
            onPress={() => setPickerOpen(true)}
            style={{ borderStyle: "dashed" }}
            className="mt-3 items-center rounded-2xl border border-neutral-700 py-10"
          >
            <Text className="text-sm text-neutral-400">
              Tap to pick gym exercises & machines
            </Text>
          </TouchableOpacity>
        ) : (
          <View className="mt-3 gap-3">
            {selected.map((item, idx) => (
              <View
                key={item.exercise._id}
                className="rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5"
              >
                <View className="flex-row items-center gap-3">
                  <Image
                    source={{ uri: item.exercise.imageUrl }}
                    style={{ width: 46, height: 46, borderRadius: 10 }}
                    contentFit="cover"
                  />
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-white">
                      {item.exercise.name}
                    </Text>
                    <Text className="text-xs capitalize text-neutral-400">
                      {item.exercise.primaryMuscle} · {item.exercise.category} (
                      {item.exercise.category === "compound" ? "3m" : "2m"} rest)
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      setSelected((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>

                <View className="mt-3 flex-row gap-2">
                  <View className="flex-1">
                    <Text className="mb-1 text-[11px] text-neutral-400">
                      Sets
                    </Text>
                    <TextInput
                      value={String(item.setsCount)}
                      keyboardType="numeric"
                      onChangeText={(val) =>
                        setSelected((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, setsCount: Math.max(1, Number(val) || 1) }
                              : row
                          )
                        )
                      }
                      className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-center text-white"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="mb-1 text-[11px] text-neutral-400">
                      Target Reps
                    </Text>
                    <TextInput
                      value={item.targetReps}
                      onChangeText={(val) =>
                        setSelected((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, targetReps: val } : row
                          )
                        )
                      }
                      className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-center text-white"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="mb-1 text-[11px] text-neutral-400">
                      Start Weight
                    </Text>
                    <TextInput
                      value={item.suggestedWeight}
                      keyboardType="numeric"
                      placeholder="Optional"
                      placeholderTextColor="#525252"
                      onChangeText={(val) =>
                        setSelected((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, suggestedWeight: val } : row
                          )
                        )
                      }
                      className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-center text-white"
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {error && <Text className="mt-4 text-sm text-red-400">{error}</Text>}
      </ScrollView>

      {/* Gym Catalog Picker Modal */}
      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView className="flex-1 bg-black">
          <View className="flex-row items-center justify-between border-b border-neutral-900 px-4 py-3">
            <Text className="text-lg font-bold text-white">Gym Exercises</Text>
            <TouchableOpacity onPress={() => setPickerOpen(false)}>
              <X size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <View className="px-4 py-3">
            <View className="flex-row items-center rounded-xl border border-neutral-800 bg-neutral-950 px-3">
              <Search size={16} color="#737373" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search bench, cable, leg press..."
                placeholderTextColor="#525252"
                className="ml-2 flex-1 py-2.5 text-white"
              />
            </View>
          </View>
          {loadingCatalog ? (
            <ActivityIndicator className="mt-8" color="#ffffff" />
          ) : (
            <ScrollView className="flex-1 px-4">
              {catalog.map((ex) => {
                const isAdded = selected.some((s) => s.exercise._id === ex._id);
                return (
                  <TouchableOpacity
                    key={ex._id}
                    onPress={() => addExercise(ex)}
                    className="mb-2.5 flex-row items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-3"
                  >
                    <Image
                      source={{ uri: ex.imageUrl }}
                      style={{ width: 48, height: 48, borderRadius: 10 }}
                      contentFit="cover"
                    />
                    <View className="flex-1">
                      <Text className="text-sm font-bold text-white">
                        {ex.name}
                      </Text>
                      <Text className="text-xs capitalize text-neutral-400">
                        {ex.primaryMuscle} · {ex.equipment.join(", ")} · {ex.category}
                      </Text>
                    </View>
                    {isAdded ? (
                      <Check size={18} color="#22c55e" />
                    ) : (
                      <Plus size={18} color="#ffffff" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
