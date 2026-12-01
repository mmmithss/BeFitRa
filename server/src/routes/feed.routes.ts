import { Router } from "express";
import { z } from "zod";
import {
  createPostComment,
  deletePostComment,
  getFeed,
  getPostComments,
  toggleLikePost,
} from "../controllers/feed.controllers.js";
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
  createCommentSchema,
  feedQuerySchema,
  objectIdSchema,
  paginationQuerySchema,
} from "../schemas/validation.schemas.js";

const router = Router();

router.use(protectRoute, attachCurrentUser);

router.get("/", validateQuery(feedQuerySchema), getFeed);
router.post(
  "/:postId/like",
  validateParams(z.object({ postId: objectIdSchema })),
  toggleLikePost
);
router.get(
  "/:postId/comments",
  validateParams(z.object({ postId: objectIdSchema })),
  validateQuery(paginationQuerySchema),
  getPostComments
);
router.post(
  "/:postId/comments",
  validateParams(z.object({ postId: objectIdSchema })),
  validateBody(createCommentSchema),
  createPostComment
);
router.delete(
  "/:postId/comments/:commentId",
  validateParams(z.object({ postId: objectIdSchema, commentId: objectIdSchema })),
  deletePostComment
);

export default router;
