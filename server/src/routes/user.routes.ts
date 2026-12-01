import { Router } from "express";
import { z } from "zod";
import {
  followUser,
  getCurrentUser,
  getUserProfile,
  syncUser,
  updateUserProfile,
} from "../controllers/user.controllers.js";
import {
  attachCurrentUser,
  protectRoute,
} from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  objectIdSchema,
  updateUserProfileSchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.get("/profile/:userName", getUserProfile);

router.post("/sync", protectRoute, syncUser);
router.get("/me", protectRoute, attachCurrentUser, getCurrentUser);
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
