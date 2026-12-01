import type { IUserDocument } from "../models/User.js";

declare global {
  namespace Express {
    interface Request {
      currentUser?: IUserDocument;
      validatedQuery?: Record<string, unknown>;
    }
  }
}

export {};
