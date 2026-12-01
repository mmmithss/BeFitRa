import type { NextFunction, Request, Response } from "express";
import { getAuth } from "@clerk/express";
import User from "../models/User.js";
import { devLog } from "../utils/devLogger.js";
import { AppError } from "../utils/errors.js";

export const protectRoute = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  devLog.enter("protectRoute", { path: req.originalUrl });
  const auth = getAuth(req);

  if (!auth || !auth.userId) {
    devLog.exit("protectRoute", { authenticated: false });
    res.status(401).json({
      success: false,
      message: "User is not authenticated",
      code: "UNAUTHORIZED",
    });
    return;
  }

  devLog.exit("protectRoute", { authenticated: true, clerkId: auth.userId });
  next();
};

export const attachCurrentUser = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  devLog.enter("attachCurrentUser");
  try {
    const auth = getAuth(req);
    if (!auth || !auth.userId) {
      throw new AppError(401, "User is not authenticated", "UNAUTHORIZED");
    }

    const user = await User.findOne({ clerkId: auth.userId });
    if (!user) {
      throw new AppError(
        404,
        "User not found in database. Sync user first.",
        "USER_NOT_FOUND"
      );
    }

    req.currentUser = user;
    devLog.exit("attachCurrentUser", { userId: user._id.toString() });
    next();
  } catch (err) {
    devLog.error("attachCurrentUser", err);
    next(err);
  }
};
