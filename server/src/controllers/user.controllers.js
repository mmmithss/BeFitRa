import asyncHandler from "express-async-handler";
import {getAuth} from "@clerk/express";
import User from "../models/User.js";
import Notifications from "../models/Notifications.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const {userName} = req.params;
  const user = await User.findOne({userName});
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.status(200).json({user});
});

export const syncUser = asyncHandler(async (req, res) => {
  const {userId} = getAuth(req);

  // check if user already exists in mongodb
  const existingUser = await User.findOne({clerkId: userId});
  if (existingUser) {
    return res.status(200).json({user: existingUser, message: "User already exists"});
  }

  // create new user from Clerk data
  const clerkUser = await clerkClient.users.getUser(userId);

  const userData = {
    clerkId: userId,
    userName: clerkUser.username,

    //full name is first name + last name but if last name is null then ""
    name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`,
    email: clerkUser.email_addresses[0].email_address,

    profilePicture: clerkUser.imageUrl || ""
  };

  const user = await User.create(userData);

  res.status(201).json({user, message: "User created successfully"});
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

export const followUser = asyncHandler(async (req, res) => {
  const {targetUserId} = req.params;
  const {userId} = getAuth(req);

  if (userId === targetUserId) {
    return res.status(400).json({message: "You cannot follow yourself"});
  }

  const currUser = await User.findOne({clerkId: userId});
  const targetUser = await User.findById(targetUserId);

  if (!currUser || !targetUser) {
    return res.status(404).json({message: "User not found"});
  }

  const isFollowing = currUser.following.includes(targetUserId);

  if (isFollowing) {
    //unfollow
    await User.findOneAndUpdate({
      clerkId: userId
    }, {
      $pull: {
        following: targetUserId
      }
    }, {new: true});
    await User.findByIdAndUpdate(targetUserId, {
      $pull: {
        followers: currUser._id
      }
    }, {new: true});
  } else {
    //follow
    await User.findOneAndUpdate({
      clerkId: userId
    }, {
      $push: {
        following: targetUserId
      }
    }, {new: true});
    await User.findByIdAndUpdate(targetUserId, {
      $push: {
        followers: currUser._id
      }
    }, {new: true});

    //create Notification
    await Notifications.create({from: currUser._id, to: targetUserId, type: "follow"});
  }

  res.status(200).json({
    message: isFollowing
      ? "User unfollowed successfully"
      : "User followed successfully"
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const {userId} = getAuth(req);
  const user = await User.findOne({clerkId: userId});
  if (!user) 
    return res.status(404).json({message: "User not found"});
  
  return res.status(200).json({user});
});