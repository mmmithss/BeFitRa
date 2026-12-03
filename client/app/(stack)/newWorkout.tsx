import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import ExercisePoseImage from "@/components/ExercisePoseImage";
import {
  BellRing,
  Check,
  ChevronLeft,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Trash2,
  Trophy,
  X,
} from "lucide-react-native";
import {
  API_BASE_URL,
  exerciseApi,
  routineApi,
  useApiClient,
  workoutApi,
} from "@/utils/api";
import { useWorkoutPreferences } from "@/context/WorkoutPreferencesContext";
import { safeGoBack } from "@/utils/navigation";
import RestTimerBar from "@/components/RestTimerBar";
import type {
  Exercise,
  SetType,
  SingleSetPRResult,
  WorkoutExerciseLog,
  WorkoutLog,
} from "@/types/api";

const TIMER_SOUND = require("../../assets/sounds/timer-done.wav");

const SET_TYPE_CYCLE: SetType[] = ["working", "warmup", "drop", "failure"];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function NewWorkoutScreen() {
  const api = useApiClient();
  const { routineId } = useLocalSearchParams<{ routineId?: string }>();
  const { currentUser, restTimers, updateRestTimers, refreshUser } =
    useWorkoutPreferences();

  const player = useAudioPlayer(TIMER_SOUND);

  const [log, setLog] = useState<WorkoutLog | null>(null);
  const [title, setTitle] = useState("Gym Workout");
  const [initializing, setInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [savingFinish, setSavingFinish] = useState(false);

  // Elapsed workout timer (starts immediately)
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(true);

  // Rest countdown timer
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState<number>(120);
  const [restCategory, setRestCategory] = useState<"compound" | "other">(
    "other"
  );
  const [restExerciseName, setRestExerciseName] = useState<string>("");
  const [restFinishedAlert, setRestFinishedAlert] = useState(false);

  // Edit default rest timer modal
  const [editRestModal, setEditRestModal] = useState(false);
  const [draftCompoundSec, setDraftCompoundSec] = useState(
    String(restTimers.compoundSeconds)
  );
  const [draftOtherSec, setDraftOtherSec] = useState(
    String(restTimers.otherSeconds)
  );

  // PR Toast notification
  const [prBanner, setPrBanner] = useState<SingleSetPRResult | null>(null);

  // Local editable inputs keyed by `${entryKey}-${setIdx}`
  const [draftInputs, setDraftInputs] = useState<
    Record<string, { weight: string; reps: string; type: SetType }>
  >({});

  // Exercise picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catalog, setCatalog] = useState<Exercise[]>([]);
  const [search, setSearch] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Finish modal (with optional Save as Routine when started empty)
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [saveAsRoutine, setSaveAsRoutine] = useState(false);
  const [routineName, setRoutineName] = useState("");

  const hasInitializedRef = useRef(false);

  const hydrateDrafts = (workoutLog: WorkoutLog) => {
    const next: Record<string, { weight: string; reps: string; type: SetType }> =
      {};
    workoutLog.exercises.forEach((ex, exIdx) => {
      const entryKey = ex._id || `${ex.exerciseId}-${exIdx}`;
      ex.sets.forEach((s, setIdx) => {
        next[`${entryKey}-${setIdx}`] = {
          weight: s.weight !== undefined ? String(s.weight) : "",
          reps: s.reps !== undefined ? String(s.reps) : "",
          type: s.type,
        };
      });
    });
    setDraftInputs(next);
  };

  const startSession = async () => {
    setInitializing(true);
    setInitError(null);
    try {
      if (!currentUser) {
        await refreshUser();
      }
      const res = routineId
        ? await workoutApi.startFromRoutine(api, String(routineId))
        : await workoutApi.start(api, { title: "Gym Workout" });
      setLog(res.data.log);
      setTitle(res.data.log.title);
      setRoutineName(res.data.log.title);
      hydrateDrafts(res.data.log);
    } catch {
      setInitError(
        `Could not start workout session. Verify backend is reachable at ${API_BASE_URL}.`
      );
    } finally {
      setInitializing(false);
    }
  };

  // Start workout immediately on screen load
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    startSession();
  }, []);

  // Workout elapsed timer
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const ringTimerAlarm = async () => {
    setRestFinishedAlert(true);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => {}
      );
    }
    try {
      await player.seekTo(0);
      player.play();
    } catch {
      // Fallback Web Audio chime if native player unavailable on web
      if (Platform.OS === "web" && typeof window !== "undefined") {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          gain.gain.setValueAtTime(0.25, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.6);
        } catch {
          // ignore
        }
      }
    }
  };

  // Rest countdown ticker
  useEffect(() => {
    if (restRemaining === null) return;
    if (restRemaining <= 0) {
      setRestRemaining(null);
      ringTimerAlarm();
      return;
    }
    const timer = setTimeout(() => {
      setRestRemaining((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [restRemaining]);

  // Auto-dismiss PR banner after 5s
  useEffect(() => {
    if (!prBanner) return;
    const t = setTimeout(() => setPrBanner(null), 5000);
    return () => clearTimeout(t);
  }, [prBanner]);

  // Load gym exercises for modal
  useEffect(() => {
    if (!pickerOpen) return;
    let active = true;
    setLoadingCatalog(true);
    exerciseApi
      .getExercises(api, { search: search || undefined, limit: 60 })
      .then((res) => {
        if (active) setCatalog(res.data.exercises);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [api, pickerOpen, search]);

  const startAutoRestTimer = (exerciseEntry: WorkoutExerciseLog) => {
    const isCompound = exerciseEntry.category === "compound";
    const seconds = isCompound
      ? restTimers.compoundSeconds
      : restTimers.otherSeconds;
    setRestCategory(isCompound ? "compound" : "other");
    setRestExerciseName(exerciseEntry.exerciseName);
    setRestFinishedAlert(false);
    setRestTotal(seconds);
    setRestRemaining(seconds);
  };

  const handleAddExercise = async (exercise: Exercise) => {
    if (!log) return;
    setPickerOpen(false);
    try {
      const res = await workoutApi.addExercise(api, log._id, {
        exerciseId: exercise._id,
        exerciseModel: "Exercise",
        sets: [{ type: "working", isCompleted: false }],
      });
      setLog(res.data.log);
      hydrateDrafts(res.data.log);
    } catch {
      Alert.alert("Error", "Could not add exercise.");
    }
  };

  const handleDeleteExercise = async (exerciseEntryId: string) => {
    if (!log) return;
    try {
      const res = await workoutApi.deleteExercise(api, log._id, exerciseEntryId);
      setLog(res.data.log);
      hydrateDrafts(res.data.log);
    } catch {
      // ignore
    }
  };

  const handleAddBlankSet = async (exerciseEntry: WorkoutExerciseLog) => {
    if (!log || !exerciseEntry._id) return;
    const lastSet = exerciseEntry.sets[exerciseEntry.sets.length - 1];
    try {
      const res = await workoutApi.addSet(api, log._id, exerciseEntry._id, {
        type: "working",
        weight: lastSet?.weight,
        reps: lastSet?.reps,
        isCompleted: false,
      });
      setLog(res.data.log);
      hydrateDrafts(res.data.log);
    } catch {
      // ignore
    }
  };

  const handleSaveSet = async (
    exerciseEntry: WorkoutExerciseLog,
    exIdx: number,
    setIdx: number
  ) => {
    if (!log || !exerciseEntry._id) return;
    const entryKey = exerciseEntry._id || `${exerciseEntry.exerciseId}-${exIdx}`;
    const draft = draftInputs[`${entryKey}-${setIdx}`];
    const currentSet = exerciseEntry.sets[setIdx];
    const weightVal =
      draft?.weight !== undefined && draft.weight.trim() !== ""
        ? Number(draft.weight)
        : currentSet?.weight ?? currentSet?.previous?.weight ?? 0;
    const repsVal =
      draft?.reps !== undefined && draft.reps.trim() !== ""
        ? Number(draft.reps)
        : currentSet?.reps ?? currentSet?.previous?.reps ?? 0;
    const setType = draft?.type ?? currentSet?.type ?? "working";

    try {
      const res = currentSet?._id
        ? await workoutApi.updateSet(
            api,
            log._id,
            exerciseEntry._id,
            currentSet._id,
            {
              type: setType,
              weight: weightVal,
              reps: repsVal,
              isCompleted: true,
            }
          )
        : await workoutApi.addSet(api, log._id, exerciseEntry._id, {
            type: setType,
            weight: weightVal,
            reps: repsVal,
            isCompleted: true,
          });

      setLog(res.data.log);
      hydrateDrafts(res.data.log);

      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }

      if (res.data.setPR?.isPR) {
        setPrBanner(res.data.setPR);
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        }
      }

      // Automatically start rest timer upon saving a set
      startAutoRestTimer(exerciseEntry);
    } catch {
      Alert.alert("Error", "Could not save set.");
    }
  };

  const handleCycleSetType = (
    entryKey: string,
    setIdx: number,
    currentType: SetType
  ) => {
    const nextIdx = (SET_TYPE_CYCLE.indexOf(currentType) + 1) % SET_TYPE_CYCLE.length;
    const nextType = SET_TYPE_CYCLE[nextIdx]!;
    setDraftInputs((prev) => ({
      ...prev,
      [`${entryKey}-${setIdx}`]: {
        weight: prev[`${entryKey}-${setIdx}`]?.weight ?? "",
        reps: prev[`${entryKey}-${setIdx}`]?.reps ?? "",
        type: nextType,
      },
    }));
  };

  const handleFinishWorkout = async () => {
    if (!log) return;
    if (log.exercises.length === 0) {
      Alert.alert(
        "Empty Workout",
        "Add at least one exercise before finishing your workout."
      );
      return;
    }

    setSavingFinish(true);
    try {
      const durationMin = Math.max(1, Math.round(elapsedSec / 60));
      const res = await workoutApi.finish(api, log._id, {
        title: title.trim() || "Gym Workout",
        duration: durationMin,
      });

      if (saveAsRoutine && !routineId) {
        await routineApi
          .createFromLog(api, log._id, {
            name: routineName.trim() || title.trim() || "Saved Routine",
          })
          .catch(() => {});
      }

      await refreshUser();
      setFinishModalOpen(false);
      router.replace({
        pathname: "/(stack)/workoutSummary",
        params: {
          logId: res.data.log._id,
          prsCount: String(res.data.prsAchieved.length),
        },
      });
    } catch {
      Alert.alert("Error", "Could not finish workout.");
    } finally {
      setSavingFinish(false);
    }
  };

  const weightUnit =
    currentUser?.preferences?.unitSystem === "imperial" ? "lbs" : "kg";

  if (initializing) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#ffffff" />
        <Text className="mt-3 text-sm text-neutral-400">
          Starting workout session...
        </Text>
      </SafeAreaView>
    );
  }

  if (initError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-black px-6">
        <Text className="text-lg font-bold text-white">
          Unable to Start Workout
        </Text>
        <Text className="mt-2 text-center text-xs text-neutral-400">
          {initError}
        </Text>
        <View className="mt-5 flex-row gap-3">
          <TouchableOpacity
            onPress={() => safeGoBack("/(tabs)")}
            className="rounded-full border border-neutral-700 px-5 py-2.5"
          >
            <Text className="font-semibold text-white">Go Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={startSession}
            className="rounded-full bg-white px-5 py-2.5"
          >
            <Text className="font-bold text-black">Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-black">
      {/* Top Header with Live Elapsed Timer */}
      <View className="flex-row items-center justify-between border-b border-neutral-900 px-4 py-3">
        <View className="flex-row items-center gap-2 flex-1 min-w-0 pr-2">
          <TouchableOpacity
            onPress={() => safeGoBack("/(tabs)")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 items-center justify-center rounded-full"
          >
            <ChevronLeft size={26} color="#ffffff" />
          </TouchableOpacity>
          <View className="flex-1 min-w-0">
            <TextInput
              value={title}
              onChangeText={setTitle}
              className="text-base font-bold text-white"
              placeholder="Workout Title"
              placeholderTextColor="#737373"
            />
            <View className="flex-row items-center gap-2">
              <Text className="text-sm font-semibold text-red-500">
                {formatClock(elapsedSec)}
              </Text>
              <TouchableOpacity
                onPress={() => setIsRunning((r) => !r)}
                className="p-0.5"
              >
                {isRunning ? (
                  <Pause size={14} color="#ef4444" />
                ) : (
                  <Play size={14} color="#ef4444" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => {
              setDraftCompoundSec(String(restTimers.compoundSeconds));
              setDraftOtherSec(String(restTimers.otherSeconds));
              setEditRestModal(true);
            }}
            className="rounded-full border border-neutral-800 bg-neutral-950 p-2"
          >
            <Settings size={17} color="#a3a3a3" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setFinishModalOpen(true)}
            className="rounded-full bg-emerald-500 px-4 py-2"
          >
            <Text className="text-xs font-bold text-black">Finish</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Instant PR Notification Banner */}
      {prBanner && (
        <View className="mx-4 mt-3 flex-row items-center justify-between gap-3 rounded-2xl border border-amber-500/60 bg-amber-500/20 px-4 py-3">
          <View className="flex-1 min-w-0 flex-row items-center gap-3">
            <Trophy size={20} color="#fbbf24" />
            <View className="flex-1 min-w-0">
              <Text className="text-sm font-extrabold text-amber-300">
                NEW PERSONAL RECORD!
              </Text>
              <Text className="text-xs leading-4 text-amber-100">
                {prBanner.exerciseName}
                {prBanner.newBestWeight
                  ? ` · ${prBanner.newBestWeight} ${prBanner.unit} (prev ${prBanner.previousBestWeight} ${prBanner.unit})`
                  : ""}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setPrBanner(null)}
            className="shrink-0 p-1"
          >
            <X size={16} color="#fbbf24" />
          </TouchableOpacity>
        </View>
      )}

      {/* Rest Complete Alert Banner (responsive across all screen widths) */}
      {restFinishedAlert && (
        <View className="mx-4 mt-3 flex-row items-center justify-between gap-2 rounded-2xl border border-cyan-500/50 bg-cyan-500/20 px-4 py-3">
          <View className="flex-1 min-w-0 flex-row items-center gap-2.5 pr-1">
            <BellRing size={18} color="#22d3ee" />
            <Text className="flex-1 text-xs font-bold leading-4 text-cyan-200">
              Rest finished! Ready for your next set on {restExerciseName}.
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setRestFinishedAlert(false)}
            className="shrink-0 p-1"
          >
            <X size={16} color="#22d3ee" />
          </TouchableOpacity>
        </View>
      )}

      {/* Exercise Cards List */}
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 180 }}
      >
        {!log || log.exercises.length === 0 ? (
          <View className="mt-12 items-center rounded-2xl border border-dashed border-neutral-800 px-6 py-12">
            <Text className="text-base font-semibold text-white">
              Empty Workout Started
            </Text>
            <Text className="mt-1 text-center text-xs text-neutral-400">
              Add your gym exercises below. Saving any set checks for a PR and starts your rest timer automatically.
            </Text>
          </View>
        ) : (
          <View className="gap-4">
            {log.exercises.map((ex, exIdx) => {
              const entryKey = ex._id || `${ex.exerciseId}-${exIdx}`;
              const defaultRestMin =
                ex.category === "compound"
                  ? formatClock(restTimers.compoundSeconds)
                  : formatClock(restTimers.otherSeconds);

              return (
                <View
                  key={entryKey}
                  className="rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3 flex-1 pr-2">
                      <ExercisePoseImage
                        imageUrl={ex.imageUrl}
                        images={ex.images}
                        size={40}
                        borderRadius={10}
                      />
                      <View className="flex-1">
                        <Text className="text-base font-bold text-white">
                          {ex.exerciseName}
                        </Text>
                        <Text className="text-[11px] capitalize text-neutral-400">
                          {ex.primaryMuscle || "gym"} · {ex.category || "isolation"} ·{" "}
                          {defaultRestMin} rest
                        </Text>
                      </View>
                    </View>
                    {ex._id && (
                      <TouchableOpacity
                        onPress={() => handleDeleteExercise(ex._id!)}
                      >
                        <Trash2 size={16} color="#737373" />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Table Header */}
                  <View className="mt-3 flex-row items-center px-1 pb-1">
                    <Text className="w-14 text-[10px] font-semibold uppercase text-neutral-500">
                      Set
                    </Text>
                    <Text className="w-20 text-[10px] font-semibold uppercase text-neutral-500">
                      Previous
                    </Text>
                    <Text className="flex-1 text-center text-[10px] font-semibold uppercase text-neutral-500">
                      {weightUnit}
                    </Text>
                    <Text className="flex-1 text-center text-[10px] font-semibold uppercase text-neutral-500">
                      Reps
                    </Text>
                    <Text className="w-12 text-right text-[10px] font-semibold uppercase text-neutral-500">
                      Save
                    </Text>
                  </View>

                  {/* Set Rows */}
                  <View className="gap-2">
                    {ex.sets.map((s, setIdx) => {
                      const key = `${entryKey}-${setIdx}`;
                      const draft = draftInputs[key] ?? {
                        weight: s.weight !== undefined ? String(s.weight) : "",
                        reps: s.reps !== undefined ? String(s.reps) : "",
                        type: s.type,
                      };
                      const prevLabel =
                        s.previous?.weight !== undefined &&
                        s.previous?.reps !== undefined
                          ? `${s.previous.weight}×${s.previous.reps}`
                          : "—";

                      return (
                        <View
                          key={s._id || key}
                          className={`flex-row items-center rounded-xl px-1.5 py-1.5 ${
                            s.isPR
                              ? "border border-amber-500/40 bg-amber-500/10"
                              : s.isCompleted
                                ? "bg-emerald-500/10"
                                : "bg-neutral-900"
                          }`}
                        >
                          <TouchableOpacity
                            onPress={() =>
                              handleCycleSetType(entryKey, setIdx, draft.type)
                            }
                            className="w-14 flex-row items-center gap-1"
                          >
                            <Text className="text-xs font-bold text-white">
                              {setIdx + 1}
                            </Text>
                            <Text className="text-[10px] uppercase text-neutral-400">
                              {draft.type.slice(0, 1)}
                            </Text>
                            {s.isPR && <Trophy size={11} color="#fbbf24" />}
                          </TouchableOpacity>

                          <Text className="w-20 text-xs text-neutral-400">
                            {prevLabel}
                          </Text>

                          <TextInput
                            value={draft.weight}
                            keyboardType="numeric"
                            placeholder={
                              s.previous?.weight !== undefined
                                ? String(s.previous.weight)
                                : "0"
                            }
                            placeholderTextColor="#525252"
                            onChangeText={(val) =>
                              setDraftInputs((prev) => ({
                                ...prev,
                                [key]: { ...draft, weight: val },
                              }))
                            }
                            className="mx-1 flex-1 rounded-lg bg-black/50 py-1.5 text-center text-sm font-semibold text-white"
                          />

                          <TextInput
                            value={draft.reps}
                            keyboardType="numeric"
                            placeholder={
                              s.previous?.reps !== undefined
                                ? String(s.previous.reps)
                                : "0"
                            }
                            placeholderTextColor="#525252"
                            onChangeText={(val) =>
                              setDraftInputs((prev) => ({
                                ...prev,
                                [key]: { ...draft, reps: val },
                              }))
                            }
                            className="mx-1 flex-1 rounded-lg bg-black/50 py-1.5 text-center text-sm font-semibold text-white"
                          />

                          <TouchableOpacity
                            onPress={() => handleSaveSet(ex, exIdx, setIdx)}
                            className={`ml-1 h-8 w-10 items-center justify-center rounded-lg ${
                              s.isCompleted ? "bg-emerald-500" : "bg-neutral-800"
                            }`}
                          >
                            <Check
                              size={16}
                              color={s.isCompleted ? "#000000" : "#ffffff"}
                            />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    onPress={() => handleAddBlankSet(ex)}
                    className="mt-2.5 items-center rounded-xl border border-neutral-800 py-2"
                  >
                    <Text className="text-xs font-semibold text-neutral-300">
                      + Add Set
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <TouchableOpacity
          onPress={() => setPickerOpen(true)}
          className="mt-5 flex-row items-center justify-center rounded-full bg-white py-3.5"
        >
          <Plus size={18} color="#000000" />
          <Text className="ml-1.5 text-base font-bold text-black">
            Add Exercise
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Sticky Rest Countdown Bar with SVG Border Progress & 10s Yellow Pulse */}
      {restRemaining !== null && (
        <RestTimerBar
          remaining={restRemaining}
          total={restTotal}
          category={restCategory}
          exerciseName={restExerciseName}
          onAdjust={(delta) => {
            setRestRemaining((prev) => {
              if (prev === null) return null;
              const next = Math.max(5, prev + delta);
              setRestTotal((t) => Math.max(t, next));
              return next;
            });
          }}
          onSkip={() => setRestRemaining(null)}
        />
      )}

      {/* Exercise Picker Modal */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-black">
          <View className="flex-row items-center justify-between border-b border-neutral-900 px-4 py-3">
            <Text className="text-lg font-bold text-white">Add Gym Exercise</Text>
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
                placeholder="Search bench, squat, cable, machine..."
                placeholderTextColor="#525252"
                className="ml-2 flex-1 py-2.5 text-white"
              />
            </View>
          </View>
          {loadingCatalog ? (
            <ActivityIndicator className="mt-8" color="#ffffff" />
          ) : (
            <ScrollView className="flex-1 px-4">
              {catalog.map((ex) => (
                <TouchableOpacity
                  key={ex._id}
                  onPress={() => handleAddExercise(ex)}
                  className="mb-2.5 flex-row items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-3"
                >
                  <ExercisePoseImage
                    imageUrl={ex.imageUrl}
                    images={ex.images}
                    size={46}
                    borderRadius={10}
                    autoAnimate
                  />
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-white">
                      {ex.name}
                    </Text>
                    <Text className="text-xs capitalize text-neutral-400">
                      {ex.primaryMuscle} · {ex.category} (
                      {ex.category === "compound"
                        ? formatClock(restTimers.compoundSeconds)
                        : formatClock(restTimers.otherSeconds)}{" "}
                      rest)
                    </Text>
                  </View>
                  <Plus size={18} color="#ffffff" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Edit Rest Timer Defaults Modal */}
      <Modal
        visible={editRestModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEditRestModal(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/80 px-5">
          <View className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
            <Text className="text-lg font-bold text-white">
              Edit Rest Timer Defaults (Seconds)
            </Text>
            <Text className="mt-1 text-xs text-neutral-400">
              Saved per user & kept in memory for instant countdowns.
            </Text>
            <Text className="mt-4 text-xs text-neutral-300">
              Compound Exercises (default 180s = 3m)
            </Text>
            <TextInput
              value={draftCompoundSec}
              onChangeText={setDraftCompoundSec}
              keyboardType="numeric"
              className="mt-1 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
            />
            <Text className="mt-3 text-xs text-neutral-300">
              Other Exercises (default 120s = 2m)
            </Text>
            <TextInput
              value={draftOtherSec}
              onChangeText={setDraftOtherSec}
              keyboardType="numeric"
              className="mt-1 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white"
            />
            <View className="mt-5 flex-row gap-3">
              <TouchableOpacity
                onPress={() => setEditRestModal(false)}
                className="flex-1 items-center rounded-xl bg-neutral-800 py-2.5"
              >
                <Text className="font-semibold text-white">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  await updateRestTimers({
                    compoundSeconds: Math.max(
                      15,
                      Math.min(600, Number(draftCompoundSec) || 180)
                    ),
                    otherSeconds: Math.max(
                      15,
                      Math.min(600, Number(draftOtherSec) || 120)
                    ),
                  });
                  setEditRestModal(false);
                }}
                className="flex-1 items-center rounded-xl bg-white py-2.5"
              >
                <Text className="font-bold text-black">Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Finish Workout Modal */}
      <Modal
        visible={finishModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFinishModalOpen(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/80 px-5">
          <View className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
            <Text className="text-lg font-bold text-white">
              Finish & Save Workout?
            </Text>
            <Text className="mt-1 text-xs text-neutral-400">
              Duration: {Math.max(1, Math.round(elapsedSec / 60))} min ·{" "}
              {log?.exercises.length ?? 0} exercises
            </Text>

            {!routineId && (
              <View className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900 p-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-white">
                    Save as reusable Routine
                  </Text>
                  <Switch
                    value={saveAsRoutine}
                    onValueChange={setSaveAsRoutine}
                  />
                </View>
                {saveAsRoutine && (
                  <TextInput
                    value={routineName}
                    onChangeText={setRoutineName}
                    placeholder="Routine name"
                    placeholderTextColor="#737373"
                    className="mt-2 rounded-lg border border-neutral-700 bg-black px-3 py-2 text-white"
                  />
                )}
              </View>
            )}

            <View className="mt-5 flex-row gap-3">
              <TouchableOpacity
                onPress={() => setFinishModalOpen(false)}
                className="flex-1 items-center rounded-xl bg-neutral-800 py-3"
              >
                <Text className="font-semibold text-white">Keep Training</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleFinishWorkout}
                disabled={savingFinish}
                className="flex-1 items-center rounded-xl bg-emerald-500 py-3"
              >
                {savingFinish ? (
                  <ActivityIndicator color="#000000" />
                ) : (
                  <Text className="font-bold text-black">Save Workout</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
