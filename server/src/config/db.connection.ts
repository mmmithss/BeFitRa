import mongoose from "mongoose";
import { ENV } from "./env.config.js";
import { devLog } from "../utils/devLogger.js";

let cachedConnection: Promise<typeof mongoose> | null = null;

const connectDB = async (): Promise<typeof mongoose> => {
  devLog.enter("connectDB");
  if (mongoose.connection.readyState === 1) {
    devLog.exit("connectDB", { cached: true });
    return mongoose;
  }

  if (!ENV.MONGO_URI) {
    throw new Error("MONGO_URI environment variable is not defined");
  }

  try {
    if (!cachedConnection) {
      cachedConnection = mongoose.connect(ENV.MONGO_URI);
    }
    const conn = await cachedConnection;
    console.log(`Database connected successfully: ${conn.connection.host}`);
    devLog.exit("connectDB", { host: conn.connection.host });
    return conn;
  } catch (error) {
    cachedConnection = null;
    devLog.error("connectDB", error);
    console.error("Database connection error:", error);
    process.exit(1);
  }
};

export default connectDB;
