import type { Response } from "express";

/** Single response envelope: { data, meta } (TDD 9). Errors use { error } via errorHandler. */
export const ok = <T>(res: Response, data: T, meta?: Record<string, unknown>, status = 200) =>
  res.status(status).json(meta ? { data, meta } : { data });
export const created = <T>(res: Response, data: T) => ok(res, data, undefined, 201);
