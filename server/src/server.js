import express from "express";
import dotenv from "dotenv";
import connectDB from "./lib/db.connection.js";

dotenv.config();

const app = express();

connectDB();

//middlewares
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});