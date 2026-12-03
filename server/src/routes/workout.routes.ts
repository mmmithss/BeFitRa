import { Router } from "express";
import { z } from "zod";
import {
  addExerciseToLog,
  addSetToExercise,
  deleteExerciseFromLog,
  deleteSetFromExercise,
  deleteWorkoutLog,
  finishWorkout,
  getAnalytics,
  getExercisePR,
  getLogs,
  getMyWorkoutSummary,
  getPreviousOfExercise,
  getWorkoutLogById,
  logCompletedWorkout,
  startWorkout,
  startWorkoutFromRoutine,
  updateSetInExercise,
} from "../controllers/workout.controllers.js";
import { getShareCard, shareWorkout } from "../controllers/feed.controllers.js";
import {
  attachCurrentUser,
  protectRoute,
} from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import {
  addExerciseToLogSchema,
  analyticsQuerySchema,
  createCompletedWorkoutLogSchema,
  finishWorkoutSchema,
  objectIdSchema,
  paginationQuerySchema,
  setInputSchema,
  shareWorkoutSchema,
  startWorkoutSchema,
  updateSetInputSchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.use(protectRoute, attachCurrentUser);

// Analytics & Summary
router.get("/analytics", validateQuery(analyticsQuerySchema), getAnalytics);
router.get("/summary", validateQuery(analyticsQuerySchema), getMyWorkoutSummary);

// Logs CRUD & end-of-session logging
router.get("/logs", validateQuery(paginationQuerySchema), getLogs);
router.post(
  "/logs",
  validateBody(createCompletedWorkoutLogSchema),
  logCompletedWorkout
);
router.get(
  "/logs/:logId",
  validateParams(z.object({ logId: objectIdSchema })),
  getWorkoutLogById
);
router.delete(
  "/logs/:logId",
  validateParams(z.object({ logId: objectIdSchema })),
  deleteWorkoutLog
);

// Live workout session flow
router.post("/start", validateBody(startWorkoutSchema), startWorkout);
router.post(
  "/start-from-routine/:routineId",
  validateParams(z.object({ routineId: objectIdSchema })),
  startWorkoutFromRoutine
);

router.post(
  "/logs/:logId/exercises",
  validateParams(z.object({ logId: objectIdSchema })),
  validateBody(addExerciseToLogSchema),
  addExerciseToLog
);
router.delete(
  "/logs/:logId/exercises/:exerciseEntryId",
  validateParams(
    z.object({ logId: objectIdSchema, exerciseEntryId: objectIdSchema })
  ),
  deleteExerciseFromLog
);

router.post(
  "/logs/:logId/exercises/:exerciseEntryId/sets",
  validateParams(
    z.object({ logId: objectIdSchema, exerciseEntryId: objectIdSchema })
  ),
  validateBody(setInputSchema),
  addSetToExercise
);
router.patch(
  "/logs/:logId/exercises/:exerciseEntryId/sets/:setId",
  validateParams(
    z.object({
      logId: objectIdSchema,
      exerciseEntryId: objectIdSchema,
      setId: objectIdSchema,
    })
  ),
  validateBody(updateSetInputSchema),
  updateSetInExercise
);
router.delete(
  "/logs/:logId/exercises/:exerciseEntryId/sets/:setId",
  validateParams(
    z.object({
      logId: objectIdSchema,
      exerciseEntryId: objectIdSchema,
      setId: objectIdSchema,
    })
  ),
  deleteSetFromExercise
);

router.patch(
  "/logs/:logId/finish",
  validateParams(z.object({ logId: objectIdSchema })),
  validateBody(finishWorkoutSchema),
  finishWorkout
);

// Share workout (Strava/Instagram-style card)
router.post(
  "/logs/:logId/share",
  validateParams(z.object({ logId: objectIdSchema })),
  validateBody(shareWorkoutSchema),
  shareWorkout
);
router.get(
  "/logs/:logId/share-card",
  validateParams(z.object({ logId: objectIdSchema })),
  getShareCard
);

// Exercise history & PR lookups
router.get(
  "/exercises/:exerciseId/previous",
  validateParams(z.object({ exerciseId: objectIdSchema })),
  getPreviousOfExercise
);
router.get(
  "/exercises/:exerciseId/pr",
  validateParams(z.object({ exerciseId: objectIdSchema })),
  getExercisePR
);

export default router;
