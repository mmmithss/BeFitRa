import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import type { Express, Request } from "express";

// Mock @clerk/express before importing createApp
const mockClerkUsers: Record<
  string,
  {
    id: string;
    username: string | null;
    firstName: string;
    lastName: string;
    emailAddresses: Array<{ emailAddress: string }>;
    imageUrl: string;
  }
> = {
  clerk_user_a: {
    id: "clerk_user_a",
    username: "alice_lifts",
    firstName: "Alice",
    lastName: "Strong",
    emailAddresses: [{ emailAddress: "alice@example.com" }],
    imageUrl: "https://example.com/alice.png",
  },
  clerk_user_b: {
    id: "clerk_user_b",
    username: null, // tests nanoid fallback
    firstName: "Bob",
    lastName: "Runner",
    emailAddresses: [{ emailAddress: "bob@example.com" }],
    imageUrl: "https://example.com/bob.png",
  },
};

vi.mock("@clerk/express", () => ({
  clerkMiddleware: () => (_req: unknown, _res: unknown, next: () => void) =>
    next(),
  getAuth: (req: Request) => {
    const header = req.headers["x-test-clerk-id"];
    const userId = typeof header === "string" && header ? header : null;
    return { userId };
  },
  clerkClient: {
    users: {
      getUser: async (clerkId: string) => {
        const user = mockClerkUsers[clerkId];
        if (!user) throw new Error(`Mock Clerk user not found: ${clerkId}`);
        return user;
      },
    },
  },
}));

import { createApp } from "../app.js";
import { createDevLogger } from "../utils/devLogger.js";
import { seedGymExercises } from "../seeds/gymExercises.seed.js";
import { evaluateUserStreak } from "../services/streak.service.js";
import User from "../models/User.js";
import Exercise from "../models/Exercise.js";
import WorkoutLog from "../models/WorkoutLog.js";
import PersonalRecord from "../models/PersonalRecord.js";
import Notifications from "../models/Notifications.js";

let mongoServer: MongoMemoryServer;
let app: Express;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp({ skipClerkMiddleware: true });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key]!.deleteMany({});
  }
});

async function syncTestUser(clerkId: string) {
  const res = await request(app)
    .post("/api/users/sync")
    .set("x-test-clerk-id", clerkId);
  expect(res.status).toBe(201);
  return res.body.user as { _id: string; userName: string; clerkId: string };
}

describe("Dev Logger (one-time NODE_ENV toggle)", () => {
  it("disables logging and returns identity traceFn when NODE_ENV is production", async () => {
    const prodLogger = createDevLogger("production");
    expect(prodLogger.enabled).toBe(false);

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    prodLogger.enter("testFn", { secret: "should-not-log" });
    prodLogger.exit("testFn");
    prodLogger.info("testInfo");
    prodLogger.error("testErr", new Error("boom"));

    const original = async (x: number) => x * 2;
    const wrapped = prodLogger.traceFn("multiply", original);
    expect(wrapped).toBe(original);
    expect(await wrapped(5)).toBe(10);

    expect(logSpy).not.toHaveBeenCalled();
    expect(errSpy).not.toHaveBeenCalled();

    logSpy.mockRestore();
    errSpy.mockRestore();
  });

  it("enables logging with secret redaction when NODE_ENV is development", async () => {
    const devLogger = createDevLogger("development");
    expect(devLogger.enabled).toBe(true);

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    const fn = devLogger.traceFn("sampleTask", async (n: number) => n + 1);
    expect(await fn(4)).toBe(5);
    devLogger.enter("login", { password: "my-secret-password", user: "alice" });

    expect(logSpy).toHaveBeenCalled();
    const combinedLogs = logSpy.mock.calls.map((c) => String(c[0])).join("\n");
    expect(combinedLogs).toContain("[DEV TRACE][ENTER] sampleTask");
    expect(combinedLogs).toContain("[DEV TRACE][EXIT]  sampleTask");
    expect(combinedLogs).toContain("[REDACTED]");
    expect(combinedLogs).not.toContain("my-secret-password");

    logSpy.mockRestore();
  });
});

describe("Auth, User Sync & Profile Isolation", () => {
  it("blocks unauthenticated requests cleanly without calling downstream handlers", async () => {
    const res = await request(app).get("/api/workouts/logs");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("UNAUTHORIZED");
  });

  it("syncs users idempotently, supports nanoid fallback, and rejects mass-assignment", async () => {
    const userA = await syncTestUser("clerk_user_a");
    expect(userA.userName).toBe("alice_lifts");

    // Second sync returns existing user (200)
    const repeat = await request(app)
      .post("/api/users/sync")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(repeat.status).toBe(200);
    expect(repeat.body.user._id).toBe(userA._id);

    // Null Clerk username triggers fit_ nanoid fallback
    const userB = await syncTestUser("clerk_user_b");
    expect(userB.userName.startsWith("fit_")).toBe(true);

    // Rejects unknown/protected fields via strict Zod validation
    const badUpdate = await request(app)
      .put("/api/users/profile")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ clerkId: "hacked_id" });
    expect(badUpdate.status).toBe(400);

    // Valid profile update works
    const goodUpdate = await request(app)
      .put("/api/users/profile")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ weight: 65, preferences: { unitSystem: "metric" } });
    expect(goodUpdate.status).toBe(200);
    expect(goodUpdate.body.user.weight).toBe(65);
  });

  it("follows/unfollows safely and prevents self-follow", async () => {
    const userA = await syncTestUser("clerk_user_a");
    const userB = await syncTestUser("clerk_user_b");

    const selfFollow = await request(app)
      .post(`/api/users/follow/${userA._id}`)
      .set("x-test-clerk-id", "clerk_user_a");
    expect(selfFollow.status).toBe(400);

    const followRes = await request(app)
      .post(`/api/users/follow/${userB._id}`)
      .set("x-test-clerk-id", "clerk_user_a");
    expect(followRes.status).toBe(200);
    expect(followRes.body.following).toBe(true);

    const notifs = await Notifications.find({ to: userB._id, type: "follow" });
    expect(notifs).toHaveLength(1);

    const unfollowRes = await request(app)
      .post(`/api/users/follow/${userB._id}`)
      .set("x-test-clerk-id", "clerk_user_a");
    expect(unfollowRes.status).toBe(200);
    expect(unfollowRes.body.following).toBe(false);
  });
});

describe("Gym Exercise Catalog & Custom Exercises", () => {
  it("seeds gym exercises idempotently with placeholder images and filters properly", async () => {
    const first = await seedGymExercises();
    const second = await seedGymExercises();
    expect(first.total).toBeGreaterThan(20);
    expect(await Exercise.countDocuments()).toBe(second.total);

    const res = await request(app).get(
      "/api/exercises?muscle=chest&equipment=barbell"
    );
    expect(res.status).toBe(200);
    expect(res.body.exercises.length).toBeGreaterThanOrEqual(1);
    expect(res.body.exercises[0].imageUrl).toContain(
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/"
    );
    expect(res.body.exercises[0].images.length).toBeGreaterThanOrEqual(2);
    expect(res.body.exercises[0].isGymAvailable).toBe(true);
  });

  it("enforces ownership on custom exercises", async () => {
    await syncTestUser("clerk_user_a");
    await syncTestUser("clerk_user_b");

    const createRes = await request(app)
      .post("/api/exercises/custom")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        name: "Landmine Belt Squat",
        targetMuscles: ["quads", "glutes"],
        equipment: ["barbell"],
      });
    expect(createRes.status).toBe(201);
    const customId = createRes.body.exercise._id;

    const forbiddenPatch = await request(app)
      .patch(`/api/exercises/custom/${customId}`)
      .set("x-test-clerk-id", "clerk_user_b")
      .send({ name: "Hijacked" });
    expect(forbiddenPatch.status).toBe(403);
  });
});

describe("Workout Logging, User Mapping, PR Detection & Notifications", () => {
  it("logs workouts mapped to the authenticated user, detects PRs on subsequent sessions, and notifies", async () => {
    const userA = await syncTestUser("clerk_user_a");
    await syncTestUser("clerk_user_b");
    await seedGymExercises();

    const bench = await Exercise.findOne({ slug: "barbell-bench-press" });
    expect(bench).toBeTruthy();

    // Session 1: establishes baseline (no PR notification yet)
    const log1Res = await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Push Day 1",
        duration: 45,
        exercises: [
          {
            exerciseId: bench!._id.toString(),
            exerciseModel: "Exercise",
            sets: [
              { type: "warmup", weight: 40, reps: 10, isCompleted: true },
              { type: "working", weight: 80, reps: 5, isCompleted: true },
            ],
          },
        ],
      });

    expect(log1Res.status).toBe(201);
    expect(log1Res.body.log.userId).toBe(userA._id);
    expect(log1Res.body.log.score).toBeUndefined(); // No workout score
    expect(log1Res.body.log.summary.totalVolume).toBe(400); // excludes warmup 40*10
    expect(log1Res.body.prsAchieved).toHaveLength(0);

    // User B cannot see or read User A's private log
    const userBLogs = await request(app)
      .get("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_b");
    expect(userBLogs.status).toBe(200);
    expect(userBLogs.body.logs).toHaveLength(0);

    const userBRead = await request(app)
      .get(`/api/workouts/logs/${log1Res.body.log._id}`)
      .set("x-test-clerk-id", "clerk_user_b");
    expect(userBRead.status).toBe(403);

    // Session 2: beats previous PR (85kg x 5 > 80kg x 5)
    const log2Res = await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Push Day 2",
        duration: 50,
        exercises: [
          {
            exerciseId: bench!._id.toString(),
            exerciseModel: "Exercise",
            sets: [
              { type: "warmup", weight: 120, reps: 1, isCompleted: true }, // warmup ignored for PR!
              { type: "working", weight: 85, reps: 5, isCompleted: true },
            ],
          },
        ],
      });

    expect(log2Res.status).toBe(201);
    expect(log2Res.body.prsAchieved).toHaveLength(1);
    expect(log2Res.body.prsAchieved[0].prTypes).toContain("max_weight");
    expect(log2Res.body.prsAchieved[0].previousBestWeight).toBe(80);
    expect(log2Res.body.prsAchieved[0].newBestWeight).toBe(85);
    expect(log2Res.body.log.exercises[0].sets[1].isPR).toBe(true);
    expect(log2Res.body.log.exercises[0].sets[1].previous).toEqual({
      weight: 80,
      reps: 5,
    });

    const prDoc = await PersonalRecord.findOne({
      userId: userA._id,
      exerciseId: bench!._id,
    });
    expect(prDoc?.maxWeight?.value).toBe(85);

    // Automatic PR notification created & readable
    const notifRes = await request(app)
      .get("/api/notifications?unreadOnly=true")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.unreadCount).toBe(1);
    expect(notifRes.body.notifications[0].type).toBe("pr");
    expect(notifRes.body.notifications[0].metadata.newValue).toBe(85);

    const readAllRes = await request(app)
      .patch("/api/notifications/read-all")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(readAllRes.status).toBe(200);
    expect(readAllRes.body.modifiedCount).toBe(1);
  });

  it("supports live session flow (start -> add exercise -> add/update set -> finish)", async () => {
    await syncTestUser("clerk_user_a");
    await seedGymExercises();
    const squat = await Exercise.findOne({ slug: "barbell-back-squat" });

    const startRes = await request(app)
      .post("/api/workouts/start")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ title: "Leg Day Live" });
    expect(startRes.status).toBe(201);
    const logId = startRes.body.log._id;

    const addExRes = await request(app)
      .post(`/api/workouts/logs/${logId}/exercises`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        exerciseId: squat!._id.toString(),
        exerciseModel: "Exercise",
        sets: [{ type: "working", weight: 100, reps: 5, isCompleted: true }],
      });
    expect(addExRes.status).toBe(200);
    const entryId = addExRes.body.log.exercises[0]._id;

    const addSetRes = await request(app)
      .post(`/api/workouts/logs/${logId}/exercises/${entryId}/sets`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ type: "working", weight: 105, reps: 5, isCompleted: true });
    expect(addSetRes.status).toBe(200);
    const setId = addSetRes.body.log.exercises[0].sets[1]._id;

    const patchSetRes = await request(app)
      .patch(`/api/workouts/logs/${logId}/exercises/${entryId}/sets/${setId}`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ weight: 110 });
    expect(patchSetRes.status).toBe(200);

    const finishRes = await request(app)
      .patch(`/api/workouts/logs/${logId}/finish`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ duration: 40 });
    expect(finishRes.status).toBe(200);
    expect(finishRes.body.log.status).toBe("completed");
    expect(finishRes.body.log.summary.totalVolume).toBe(1050); // 100*5 + 110*5
  });
});

describe("Routines, Splits & Strava/Instagram-Style Workout Sharing", () => {
  it("saves a workout as a routine, starts from it, shares a workout card, and handles likes/comments", async () => {
    const userA = await syncTestUser("clerk_user_a");
    await syncTestUser("clerk_user_b");
    await seedGymExercises();

    const row = await Exercise.findOne({ slug: "seated-cable-row" });

    // 1. Log workout
    const logRes = await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Pull Day",
        duration: 55,
        exercises: [
          {
            exerciseId: row!._id.toString(),
            exerciseModel: "Exercise",
            sets: [
              { type: "working", weight: 60, reps: 10, isCompleted: true },
              { type: "working", weight: 65, reps: 8, isCompleted: true },
            ],
          },
        ],
      });
    expect(logRes.status).toBe(201);
    const logId = logRes.body.log._id;

    // 2. Save workout as a Routine
    const routineRes = await request(app)
      .post(`/api/routines/from-log/${logId}`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ name: "My Pull Routine" });
    expect(routineRes.status).toBe(201);
    const routineId = routineRes.body.routine._id;
    expect(routineRes.body.routine.exercises[0].targetSets).toHaveLength(2);

    // 3. Start a new workout from that Routine with previous sets populated
    const fromRoutineRes = await request(app)
      .post(`/api/workouts/start-from-routine/${routineId}`)
      .set("x-test-clerk-id", "clerk_user_a");
    expect(fromRoutineRes.status).toBe(201);
    expect(
      fromRoutineRes.body.log.exercises[0].sets[0].previous
    ).toEqual({ weight: 60, reps: 10 });

    // 4. Share workout with photo URL & rich Instagram/Strava-style share card
    const shareRes = await request(app)
      .post(`/api/workouts/logs/${logId}/share`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        caption: "Crushed back day at the gym!",
        photo: "https://placehold.co/800x1000?text=Post+Workout",
        visibility: "public",
        shareStyle: "strava-overlay",
      });
    expect(shareRes.status).toBe(200);
    expect(shareRes.body.shareCard.photo).toBe(
      "https://placehold.co/800x1000?text=Post+Workout"
    );
    expect(shareRes.body.shareCard.stats.totalVolume).toBe(1120);
    expect(shareRes.body.shareCard.exercisesBreakdown).toHaveLength(1);

    // 5. User B views feed, likes, and comments
    const feedRes = await request(app)
      .get("/api/feed")
      .set("x-test-clerk-id", "clerk_user_b");
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.feed).toHaveLength(1);
    expect(feedRes.body.feed[0].postId).toBe(logId);

    const likeRes = await request(app)
      .post(`/api/feed/${logId}/like`)
      .set("x-test-clerk-id", "clerk_user_b");
    expect(likeRes.status).toBe(200);
    expect(likeRes.body.liked).toBe(true);
    expect(likeRes.body.likesCount).toBe(1);

    const commentRes = await request(app)
      .post(`/api/feed/${logId}/comments`)
      .set("x-test-clerk-id", "clerk_user_b")
      .send({ text: "Beast mode!" });
    expect(commentRes.status).toBe(201);
    expect(commentRes.body.comment.text).toBe("Beast mode!");

    // User A receives like & comment notifications
    const userANotifs = await request(app)
      .get("/api/notifications")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(userANotifs.status).toBe(200);
    const types = userANotifs.body.notifications.map(
      (n: { type: string }) => n.type
    );
    expect(types).toContain("like");
    expect(types).toContain("comment");

    // Verify WorkoutLog persisted correctly in DB
    const storedLog = await WorkoutLog.findById(logId);
    expect(storedLog?.userId.toString()).toBe(userA._id);
    expect(storedLog?.commentsCount).toBe(1);

    // 6. Delete comment and verify commentsCount decrements
    const commentId = commentRes.body.comment._id;
    const delCommentRes = await request(app)
      .delete(`/api/feed/${logId}/comments/${commentId}`)
      .set("x-test-clerk-id", "clerk_user_b");
    expect(delCommentRes.status).toBe(200);
    const afterCommentDelete = await WorkoutLog.findById(logId);
    expect(afterCommentDelete?.commentsCount).toBe(0);
  });

  it("supports workout splits CRUD with ownership isolation and custom exercises in logs", async () => {
    const userA = await syncTestUser("clerk_user_a");
    await syncTestUser("clerk_user_b");

    const customRes = await request(app)
      .post("/api/exercises/custom")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        name: "Pendulum Squat",
        targetMuscles: ["quads"],
        equipment: ["machine"],
      });
    expect(customRes.status).toBe(201);
    const customId = customRes.body.exercise._id;

    // Log a workout using the CustomExercise
    const customLogRes = await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Quad Focus",
        duration: 35,
        exercises: [
          {
            exerciseId: customId,
            exerciseModel: "CustomExercise",
            sets: [{ type: "working", weight: 90, reps: 10, isCompleted: true }],
          },
        ],
      });
    expect(customLogRes.status).toBe(201);
    expect(customLogRes.body.log.userId).toBe(userA._id);
    expect(customLogRes.body.log.exercises[0].exerciseName).toBe("Pendulum Squat");

    // Create & manage a WorkoutSplitTemplate
    const splitRes = await request(app)
      .post("/api/splits")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        name: "Upper / Lower",
        workouts: [
          {
            name: "Lower A",
            exercises: [
              {
                exerciseId: customId,
                exerciseModel: "CustomExercise",
                sets: [{ type: "working", targetReps: "8-12" }],
              },
            ],
          },
        ],
      });
    expect(splitRes.status).toBe(201);
    const splitId = splitRes.body.split._id;

    const forbiddenSplit = await request(app)
      .delete(`/api/splits/${splitId}`)
      .set("x-test-clerk-id", "clerk_user_b");
    expect(forbiddenSplit.status).toBe(403);

    const listSplits = await request(app)
      .get("/api/splits")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(listSplits.status).toBe(200);
    expect(listSplits.body.splits).toHaveLength(1);
  });

  it("computes dynamic age from DOB, hides private height/weight on public profile, and persists rest/weekly preferences", async () => {
    const userA = await syncTestUser("clerk_user_a");
    await syncTestUser("clerk_user_b");

    const dob = new Date();
    dob.setUTCFullYear(dob.getUTCFullYear() - 24);
    dob.setUTCMonth(0, 1);

    const updateRes = await request(app)
      .put("/api/users/profile")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        dateOfBirth: dob.toISOString(),
        height: 178,
        weight: 74,
        isBodyMetricsPublic: false,
        hasCompletedSetup: true,
        preferences: {
          weeklyGoalDays: 5,
          restTimers: { compoundSeconds: 210, otherSeconds: 90 },
        },
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user.age).toBeGreaterThanOrEqual(23);
    expect(updateRes.body.user.height).toBe(178);
    expect(updateRes.body.user.weight).toBe(74);
    expect(updateRes.body.user.preferences.weeklyGoalDays).toBe(5);
    expect(updateRes.body.user.preferences.restTimers.compoundSeconds).toBe(210);

    // Public profile view hides height, weight, and dateOfBirth when private
    const publicProfile = await request(app)
      .get(`/api/users/profile/${userA.userName}`)
      .set("x-test-clerk-id", "clerk_user_b");
    expect(publicProfile.status).toBe(200);
    expect(publicProfile.body.user.age).toBeGreaterThanOrEqual(23);
    expect(publicProfile.body.user.height).toBeUndefined();
    expect(publicProfile.body.user.weight).toBeUndefined();
    expect(publicProfile.body.user.dateOfBirth).toBeUndefined();

    // Toggling isBodyMetricsPublic exposes height & weight publicly
    await request(app)
      .put("/api/users/profile")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ isBodyMetricsPublic: true });

    const publicVisible = await request(app)
      .get(`/api/users/profile/${userA.userName}`)
      .set("x-test-clerk-id", "clerk_user_b");
    expect(publicVisible.body.user.height).toBe(178);
    expect(publicVisible.body.user.weight).toBe(74);
  });

  it("detects live per-set PRs, updates workout streak with 3-day skip rule, and serves 1m analytics", async () => {
    const userA = await syncTestUser("clerk_user_a");
    await seedGymExercises();
    const bench = await Exercise.findOne({ slug: "barbell-bench-press" });

    // Baseline session: 80kg x 5
    await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Baseline Bench",
        duration: 30,
        exercises: [
          {
            exerciseId: bench!._id.toString(),
            exerciseModel: "Exercise",
            sets: [{ type: "working", weight: 80, reps: 5, isCompleted: true }],
          },
        ],
      });

    // Live session: add exercise, save a 90kg set -> immediate setPR notification!
    const startRes = await request(app)
      .post("/api/workouts/start")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ title: "Live Bench" });
    const logId = startRes.body.log._id;

    const addExRes = await request(app)
      .post(`/api/workouts/logs/${logId}/exercises`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        exerciseId: bench!._id.toString(),
        exerciseModel: "Exercise",
        sets: [{ type: "working", weight: 70, reps: 5, isCompleted: true }],
      });
    expect(addExRes.body.log.exercises[0].category).toBe("compound");
    const entryId = addExRes.body.log.exercises[0]._id;

    const prSetRes = await request(app)
      .post(`/api/workouts/logs/${logId}/exercises/${entryId}/sets`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ type: "working", weight: 90, reps: 5, isCompleted: true });
    expect(prSetRes.status).toBe(200);
    expect(prSetRes.body.setPR.isPR).toBe(true);
    expect(prSetRes.body.setPR.newBestWeight).toBe(90);

    const finishRes = await request(app)
      .patch(`/api/workouts/logs/${logId}/finish`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ duration: 35 });
    expect(finishRes.status).toBe(200);
    expect(finishRes.body.streak.current).toBe(1);

    // Analytics 1m endpoint returns continuous 30-day series and description
    const analyticsRes = await request(app)
      .get("/api/workouts/analytics?range=1m")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.analytics.series).toHaveLength(30);
    expect(analyticsRes.body.analytics.totals.totalWorkouts).toBe(2);
    expect(analyticsRes.body.analytics.trendDescription).toContain("2 workouts");

    // Verify streak breaks after 3 continuous skipped days when weeklyGoalDays = 5
    const dbUser = await User.findById(userA._id);
    dbUser!.preferences.weeklyGoalDays = 5;
    dbUser!.streak.lastWorkoutDate = new Date(Date.now() - 4 * 86_400_000);
    const evaluatedBroken = evaluateUserStreak(dbUser!);
    expect(evaluatedBroken.current).toBe(0);
  });

  it("exposes cross-site public and authenticated summary & streak APIs while preserving privacy", async () => {
    const userA = await syncTestUser("clerk_user_a");
    await seedGymExercises();
    const bench = await Exercise.findOne({ slug: "barbell-bench-press" });

    // Set private height/weight on User A
    await request(app)
      .put("/api/users/profile")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        height: 180,
        weight: 78,
        isBodyMetricsPublic: false,
        preferences: { weeklyGoalDays: 4 },
      });

    // Log 1 private workout and 1 public shared workout
    await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Private Push",
        duration: 40,
        exercises: [
          {
            exerciseId: bench!._id.toString(),
            exerciseModel: "Exercise",
            sets: [{ type: "working", weight: 80, reps: 8, isCompleted: true }],
          },
        ],
      });

    const sharedLogRes = await request(app)
      .post("/api/workouts/logs")
      .set("x-test-clerk-id", "clerk_user_a")
      .send({
        title: "Public Bench",
        duration: 45,
        exercises: [
          {
            exerciseId: bench!._id.toString(),
            exerciseModel: "Exercise",
            sets: [{ type: "working", weight: 85, reps: 6, isCompleted: true }],
          },
        ],
      });

    await request(app)
      .post(`/api/workouts/logs/${sharedLogRes.body.log._id}/share`)
      .set("x-test-clerk-id", "clerk_user_a")
      .send({ caption: "Shared!", visibility: "public" });

    // 1. Public Summary API (no auth required, safe for external sites)
    const pubSummary = await request(app).get(
      `/api/public/summary/${userA.userName}?range=1m`
    );
    expect(pubSummary.status).toBe(200);
    expect(pubSummary.headers["access-control-allow-origin"]).toBe("*");
    expect(pubSummary.body.user.height).toBeUndefined();
    expect(pubSummary.body.user.weight).toBeUndefined();
    expect(pubSummary.body.streak.current).toBeGreaterThanOrEqual(1);
    expect(pubSummary.body.analytics.totals.totalWorkouts).toBe(2);
    expect(pubSummary.body.recentSharedWorkouts).toHaveLength(1);
    expect(pubSummary.body.recentSharedWorkouts[0].title).toBe("Public Bench");

    // 2. Public Streak API (no auth required)
    const pubStreak = await request(app).get(
      `/api/public/streak/${userA.userName}`
    );
    expect(pubStreak.status).toBe(200);
    expect(pubStreak.body.streak.current).toBeGreaterThanOrEqual(1);
    expect(pubStreak.body.streak.weeklyGoalDays).toBe(4);
    expect(pubStreak.body.streak.isActive).toBe(true);

    // 3. Authenticated Summary & Streak APIs
    const mySummary = await request(app)
      .get("/api/workouts/summary?range=1m")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(mySummary.status).toBe(200);
    expect(mySummary.body.recentWorkouts).toHaveLength(2);

    const myStreak = await request(app)
      .get("/api/users/me/streak")
      .set("x-test-clerk-id", "clerk_user_a");
    expect(myStreak.status).toBe(200);
    expect(myStreak.body.streak.current).toBeGreaterThanOrEqual(1);
  });
});
