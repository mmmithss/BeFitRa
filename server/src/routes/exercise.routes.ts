import { Router, type NextFunction, type Request, type Response } from "express";
import { getAuth } from "@clerk/express";
import { z } from "zod";
import {
  createCustomExercise,
  deleteCustomExercise,
  getExerciseById,
  getExercises,
  getMyCustomExercises,
  updateCustomExercise,
} from "../controllers/exercise.controllers.js";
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
  createCustomExerciseSchema,
  exerciseQuerySchema,
  objectIdSchema,
  updateCustomExerciseSchema,
} from "../schemas/validation.schemas.js";
import User from "../models/User.js";

const router = Router();

// Optionally attach currentUser for GET /api/exercises when authenticated
const optionalAttachUser = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = getAuth(req);
    if (auth?.userId) {
      const user = await User.findOne({ clerkId: auth.userId });
      if (user) req.currentUser = user;
    }
  } catch {
    // Public catalog remains accessible without auth
  }
  next();
};

router.get(
  "/",
  optionalAttachUser,
  validateQuery(exerciseQuerySchema),
  getExercises
);

router.get("/custom/mine", protectRoute, attachCurrentUser, getMyCustomExercises);
router.post(
  "/custom",
  protectRoute,
  attachCurrentUser,
  validateBody(createCustomExerciseSchema),
  createCustomExercise
);
router.patch(
  "/custom/:id",
  protectRoute,
  attachCurrentUser,
  validateParams(z.object({ id: objectIdSchema })),
  validateBody(updateCustomExerciseSchema),
  updateCustomExercise
);
router.delete(
  "/custom/:id",
  protectRoute,
  attachCurrentUser,
  validateParams(z.object({ id: objectIdSchema })),
  deleteCustomExercise
);

router.get(
  "/:id",
  validateParams(z.object({ id: objectIdSchema })),
  getExerciseById
);

export default router;
