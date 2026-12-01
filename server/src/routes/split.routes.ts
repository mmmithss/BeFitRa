import { Router } from "express";
import { z } from "zod";
import {
  createSplit,
  deleteSplit,
  getSplits,
  updateSplit,
} from "../controllers/split.controllers.js";
import {
  attachCurrentUser,
  protectRoute,
} from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  createSplitSchema,
  objectIdSchema,
  updateSplitSchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.use(protectRoute, attachCurrentUser);

router.get("/", getSplits);
router.post("/", validateBody(createSplitSchema), createSplit);
router.patch(
  "/:id",
  validateParams(z.object({ id: objectIdSchema })),
  validateBody(updateSplitSchema),
  updateSplit
);
router.delete(
  "/:id",
  validateParams(z.object({ id: objectIdSchema })),
  deleteSplit
);

export default router;
