import { Router } from "express";
import { z } from "zod";
import {
  createRoutine,
  createRoutineFromLog,
  deleteRoutine,
  getRoutineById,
  getRoutines,
  updateRoutine,
} from "../controllers/routine.controllers.js";
import {
  attachCurrentUser,
  protectRoute,
} from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  createRoutineFromLogSchema,
  createRoutineSchema,
  objectIdSchema,
  updateRoutineSchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.use(protectRoute, attachCurrentUser);

router.get("/", getRoutines);
router.post("/", validateBody(createRoutineSchema), createRoutine);
router.post(
  "/from-log/:logId",
  validateParams(z.object({ logId: objectIdSchema })),
  validateBody(createRoutineFromLogSchema),
  createRoutineFromLog
);
router.get(
  "/:id",
  validateParams(z.object({ id: objectIdSchema })),
  getRoutineById
);
router.patch(
  "/:id",
  validateParams(z.object({ id: objectIdSchema })),
  validateBody(updateRoutineSchema),
  updateRoutine
);
router.delete(
  "/:id",
  validateParams(z.object({ id: objectIdSchema })),
  deleteRoutine
);

export default router;
