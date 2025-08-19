//mongodb connection
import mongoose from "mongoose";
import {ENV} from "./env.config.js";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(ENV.MONGO_URI);
    console.log(`Database connected successfully ✅ : ${conn.connection.host}`);
  } catch (error) {
    console.log(error);
    exit(1);
  }
};

export default connectDB;