import {Router} from "express";
import {getUserProfile} from "../controllers/user.controllers.js";
import {protectRoute} from "../middleware/auth.middleware.js";

const router = Router();

router.get("/profile/:userName", getUserProfile);
router.put("/profile", protectRoute, updateUserProfile);

export default router;