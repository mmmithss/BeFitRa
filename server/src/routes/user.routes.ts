import { Router } from "express";
import { z } from "zod";
import {
  followUser,
  getCurrentUser,
  getCurrentUserStreak,
  getUserProfile,
  syncUser,
  updateUserProfile,
} from "../controllers/user.controllers.js";
import {
  getPublicUserStreak,
  getPublicUserSummary,
} from "../controllers/public.controllers.js";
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
  analyticsQuerySchema,
  objectIdSchema,
  updateUserProfileSchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.get("/profile/:userName", getUserProfile);
router.get(
  "/profile/:userName/summary",
  validateQuery(analyticsQuerySchema),
  getPublicUserSummary
);
router.get("/profile/:userName/streak", getPublicUserStreak);

router.post("/sync", protectRoute, syncUser);
router.get("/me", protectRoute, attachCurrentUser, getCurrentUser);
router.get("/me/streak", protectRoute, attachCurrentUser, getCurrentUserStreak);
router.put(
  "/profile",
  protectRoute,
  attachCurrentUser,
  validateBody(updateUserProfileSchema),
  updateUserProfile
);
router.post(
  "/follow/:targetUserId",
  protectRoute,
  attachCurrentUser,
  validateParams(z.object({ targetUserId: objectIdSchema })),
  followUser
);

export default router;
