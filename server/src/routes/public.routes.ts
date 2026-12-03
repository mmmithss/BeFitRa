import { Router } from "express";
import {
  getPublicUserStreak,
  getPublicUserSummary,
} from "../controllers/public.controllers.js";
import { validateQuery } from "../middleware/validate.middleware.js";
import { analyticsQuerySchema } from "../schemas/validation.schemas.js";

const router = Router();

router.get(
  "/summary/:userName",
  validateQuery(analyticsQuerySchema),
  getPublicUserSummary
);
router.get("/streak/:userName", getPublicUserStreak);

export default router;
