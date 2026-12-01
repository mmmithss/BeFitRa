import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";

export const validateBody = <T>(schema: ZodType<T>): RequestHandler => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req.body);
    req.body = parsed;
    next();
  };
};

export const validateParams = <T>(schema: ZodType<T>): RequestHandler => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req.params);
    req.params = parsed as unknown as Request["params"];
    next();
  };
};

export const validateQuery = <T>(schema: ZodType<T>): RequestHandler => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req.query);
    req.validatedQuery = parsed as Record<string, unknown>;
    next();
  };
};
