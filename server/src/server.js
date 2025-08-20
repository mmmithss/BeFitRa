import express from "express";
import connectDB from "./config/db.connection.js";
import { ENV } from "./config/env.config.js";
import { clerkMiddleware } from "@clerk/express";
import cors from "cors";
import userRoutes from "./routes/user.routes.js";

const app = express();

//middlewares
app.use(cors());
app.use(express.json());

app.use(clerkMiddleware());

app.get("/", (req, res) => {
  res.send("Hello from server");
});

app.use("/api/users", userRoutes);

const startServer = async () => {
  try {
    await connectDB();
    if (ENV.NODE_ENV !== "production") {
      app.listen(ENV.PORT, () => {
        console.log(`Server running on port ${ENV.PORT} ...`);
      });
    }
  } catch (error) {
    console.log("Error in starting the server", error);
    process.exit(1);
  }
};

startServer();

export default app;
