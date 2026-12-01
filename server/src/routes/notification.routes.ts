import { Router } from "express";
import { z } from "zod";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../controllers/notification.controllers.js";
import {
  attachCurrentUser,
  protectRoute,
} from "../middleware/auth.middleware.js";
import {
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import {
  notificationQuerySchema,
  objectIdSchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.use(protectRoute, attachCurrentUser);

router.get("/", validateQuery(notificationQuerySchema), getNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch(
  "/:id/read",
  validateParams(z.object({ id: objectIdSchema })),
  markNotificationRead
);

export default router;
