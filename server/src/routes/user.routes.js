import {Router} from "express";
import {getUserProfile} from "../controllers/user.controllers.js";
import {protectRoute} from "../middleware/auth.middleware.js";
import {syncUser, getCurrentUser, updateUserProfile, followUser} from "../controllers/user.controllers.js";

const router = Router();

router.get("/profile/:userName", getUserProfile);

router.post("/sync", protectRoute, syncUser);
router.get("/me", protectRoute, getCurrentUser);
router.put("/profile", protectRoute, updateUserProfile);
router.post("/follow/:targetUserId", protectRoute, followUser);

export default router;
