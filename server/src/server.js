import express from "express";
import connectDB from "./config/db.connection.js";
import {ENV} from "./config/env.config.js";

const app = express();

//middlewares
app.use(express.json());

const startServer = async () => {
  try {
    await connectDB();
    app.listen(ENV.PORT, () => {
      console.log(`Server running on port ${ENV.PORT} ...`);
    });
  } catch (error) {
    console.log("Error in starting the server", error);
    process.exit(1);
  }
};
//r

startServer();