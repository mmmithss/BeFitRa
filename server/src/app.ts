import express, { type Express } from "express";
import { clerkMiddleware } from "@clerk/express";
import cors from "cors";
import type {} from "./types/express.js";
import userRoutes from "./routes/user.routes.js";
import exerciseRoutes from "./routes/exercise.routes.js";
import workoutRoutes from "./routes/workout.routes.js";
import routineRoutes from "./routes/routine.routes.js";
import splitRoutes from "./routes/split.routes.js";
import feedRoutes from "./routes/feed.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import publicRoutes from "./routes/public.routes.js";
import { devLog } from "./utils/devLogger.js";
import { errorHandler } from "./utils/errors.js";

export interface CreateAppOptions {
  skipClerkMiddleware?: boolean;
  ensureDbConnected?: express.RequestHandler;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.use(
    cors({
      origin: "*",
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  app.use(express.json());

  // Registered once at app creation; in production requestMiddleware is a no-op
  if (devLog.enabled) {
    app.use(devLog.requestMiddleware);
  }

  if (options.ensureDbConnected) {
    app.use(options.ensureDbConnected);
  }

  if (!options.skipClerkMiddleware) {
    app.use(clerkMiddleware());
  }

  app.get("/", (_req, res) => {
    res.send("Hello from server");
  });

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/public", publicRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/exercises", exerciseRoutes);
  app.use("/api/workouts", workoutRoutes);
  app.use("/api/routines", routineRoutes);
  app.use("/api/splits", splitRoutes);
  app.use("/api/feed", feedRoutes);
  app.use("/api/notifications", notificationRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
      code: "ROUTE_NOT_FOUND",
    });
  });

  app.use(errorHandler);

  return app;
}
