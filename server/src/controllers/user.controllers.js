import asyncHandler from "express-async-handler";
import {getAuth} from "@clerk/express";
import User from "../models/User.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const {userName} = req.params;
  const user = await User.findOne({userName});
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.status(200).json({user});
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const {userId} = getAuth(req);

  const user = await User.findOneAndUpdate({
    clerkId: userId
  }, req.body, {new: true});
  if (!user) {
    return res.status(404).json({message: "User not found"});
  }
  return res.status(200).json({message: "User updated successfully", user});
});