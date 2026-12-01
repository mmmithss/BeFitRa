import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ENV } from "../config/env.config.js";

export interface DevLogger {
  readonly enabled: boolean;
  enter: (fnName: string, context?: Record<string, unknown>) => void;
  exit: (fnName: string, context?: Record<string, unknown>) => void;
  info: (label: string, context?: Record<string, unknown>) => void;
  error: (fnName: string, err: unknown, context?: Record<string, unknown>) => void;
  traceFn: <TArgs extends unknown[], TReturn>(
    fnName: string,
    fn: (...args: TArgs) => Promise<TReturn>
  ) => (...args: TArgs) => Promise<TReturn>;
  requestMiddleware: RequestHandler;
}

const REDACTED_KEYS = new Set([
  "password",
  "token",
  "authorization",
  "secret",
  "clerk_secret_key",
]);

function sanitize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = REDACTED_KEYS.has(k.toLowerCase()) ? "[REDACTED]" : sanitize(v);
    }
    return out;
  }
  return value;
}

function formatContext(context?: Record<string, unknown>): string {
  if (!context || Object.keys(context).length === 0) return "";
  try {
    return ` ${JSON.stringify(sanitize(context))}`;
  } catch {
    return " [Unserializable context]";
  }
}

const noop = (): void => {};
const noopMiddleware: RequestHandler = (_req, _res, next) => next();
const identityTrace = <TArgs extends unknown[], TReturn>(
  _fnName: string,
  fn: (...args: TArgs) => Promise<TReturn>
) => fn;

/**
 * Evaluates NODE_ENV exactly once and returns either live development tracers
 * or zero-overhead no-op bindings for production/non-development environments.
 */
export function createDevLogger(nodeEnv: string): DevLogger {
  const isDev = nodeEnv === "development";

  if (!isDev) {
    return {
      enabled: false,
      enter: noop,
      exit: noop,
      info: noop,
      error: noop,
      traceFn: identityTrace,
      requestMiddleware: noopMiddleware,
    };
  }

  const enter = (fnName: string, context?: Record<string, unknown>): void => {
    console.log(`[DEV TRACE][ENTER] ${fnName}${formatContext(context)}`);
  };

  const exit = (fnName: string, context?: Record<string, unknown>): void => {
    console.log(`[DEV TRACE][EXIT]  ${fnName}${formatContext(context)}`);
  };

  const info = (label: string, context?: Record<string, unknown>): void => {
    console.log(`[DEV TRACE][INFO]  ${label}${formatContext(context)}`);
  };

  const error = (
    fnName: string,
    err: unknown,
    context?: Record<string, unknown>
  ): void => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      `[DEV TRACE][ERROR] ${fnName}: ${message}${formatContext(context)}`
    );
  };

  const traceFn = <TArgs extends unknown[], TReturn>(
    fnName: string,
    fn: (...args: TArgs) => Promise<TReturn>
  ) => {
    return async (...args: TArgs): Promise<TReturn> => {
      const start = performance.now();
      enter(fnName);
      try {
        const result = await fn(...args);
        const durationMs = Math.round((performance.now() - start) * 100) / 100;
        exit(fnName, { durationMs });
        return result;
      } catch (err) {
        const durationMs = Math.round((performance.now() - start) * 100) / 100;
        error(fnName, err, { durationMs });
        throw err;
      }
    };
  };

  const requestMiddleware: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const start = performance.now();
    const requestLabel = `${req.method} ${req.originalUrl}`;
    enter(`API ${requestLabel}`, {
      params: req.params,
      query: req.query,
      body: req.body,
    });

    res.on("finish", () => {
      const durationMs = Math.round((performance.now() - start) * 100) / 100;
      exit(`API ${requestLabel}`, {
        statusCode: res.statusCode,
        durationMs,
      });
    });

    next();
  };

  return {
    enabled: true,
    enter,
    exit,
    info,
    error,
    traceFn,
    requestMiddleware,
  };
}

/**
 * Singleton logger evaluated once at module load from ENV.NODE_ENV.
 * Callers invoke devLog.enter/exit/info/error without any per-block env checks.
 */
export const devLog: DevLogger = createDevLogger(ENV.NODE_ENV);
