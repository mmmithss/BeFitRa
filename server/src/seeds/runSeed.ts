import mongoose from "mongoose";
import connectDB from "../config/db.connection.js";
import { seedGymExercises } from "./gymExercises.seed.js";

async function run(): Promise<void> {
  await connectDB();
  const res = await seedGymExercises();
  console.log(
    `Seeded gym exercise catalog: ${res.total} exercises (${res.upserted} created/updated).`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Failed to seed gym exercises:", err);
  process.exit(1);
});
