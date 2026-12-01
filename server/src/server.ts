import type { NextFunction, Request, Response } from "express";
import connectDB from "./config/db.connection.js";
import { ENV } from "./config/env.config.js";
import { createApp } from "./app.js";
import { devLog } from "./utils/devLogger.js";

const ensureDbConnected = async (
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
};

const app = createApp({ ensureDbConnected });

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    if (ENV.NODE_ENV !== "production") {
      app.listen(ENV.PORT, () => {
        console.log(`Server running on port ${ENV.PORT} ...`);
        devLog.info("ServerStartup", {
          port: ENV.PORT,
          nodeEnv: ENV.NODE_ENV,
          devLogging: devLog.enabled,
        });
      });
    }
  } catch (error) {
    console.error("Error in starting the server", error);
    process.exit(1);
  }
};

if (ENV.NODE_ENV !== "test") {
  startServer();
}

export default app;
