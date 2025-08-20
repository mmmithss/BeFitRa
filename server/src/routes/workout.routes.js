import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getLogs } from "../controllers/workout.controllers.js";

const router = express.Router();
//protect route
router.use(protectRoute);

router.get("/logs", getLogs);
router.get("/:logId");

router.get("/:logId/:exerciseId/:setID/getPrevious");
router.get("/:exerciseId/getPR");

router.post("/start", startWorkout);
router.post("/:logId/exercise"); //ads an exercise to the log
router.post("/:logId/exercise/:exerciseId/sets"); //adds a set to an exercise in the log
router.patch("/:logId/exercise/:exerciseId/sets/:setId"); //updates a set in the log
router.delete("/:logId/exercise/:exerciseId/sets/:setId"); //deletes a set from the log
router.delete("/:logId/exercise/:exerciseId"); //deletes an exercise from the log
router.patch("/:logId/finish"); //finishes the log

export default router;
