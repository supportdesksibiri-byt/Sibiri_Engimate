import type { RequestHandler } from "express";

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (msg = "Bad request", details?: unknown) =>
  new AppError(400, "BAD_REQUEST", msg, details);
export const unauthorized = (msg = "Authentication required") =>
  new AppError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "You do not have access to this resource") =>
  new AppError(403, "FORBIDDEN", msg);
export const notFound = (msg = "Not found") => new AppError(404, "NOT_FOUND", msg);
export const conflict = (msg = "Conflict") => new AppError(409, "CONFLICT", msg);
export const tooMany = (msg = "Too many requests") => new AppError(429, "RATE_LIMITED", msg);

/** Placeholder for modules whose feature has not been built yet (see SRS feature index). */
export const notImplemented =
  (feature: string): RequestHandler =>
  (_req, _res, next) =>
    next(new AppError(501, "NOT_IMPLEMENTED", `${feature} is not implemented yet`));
