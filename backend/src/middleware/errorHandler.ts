import type { ErrorRequestHandler, RequestHandler } from "express";
import { TenantScopeError } from "#db";
import { logger } from "../config/logger";
import { isProd } from "../config/env";
import { AppError } from "../lib/errors";

export const notFoundHandler: RequestHandler = (req, res) => {
  res
    .status(404)
    .json({ error: { code: "NOT_FOUND", message: `Route ${req.method} ${req.path} not found` } });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (err instanceof TenantScopeError) {
    logger.error({ err: err.message, reqId: req.id }, "tenant scope violation");
    return res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error" } });
  }
  // MongoDB unique index violation
  if (err?.code === 11000) {
    return res
      .status(409)
      .json({ error: { code: "CONFLICT", message: "An entry with these details already exists" } });
  }
  // body-parser errors
  if (err?.type === "entity.too.large") {
    return res
      .status(413)
      .json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body too large" } });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "BAD_JSON", message: "Malformed JSON body" } });
  }
  logger.error({ err, reqId: req.id, path: req.path }, "unhandled error");
  res.status(500).json({
    error: {
      code: "INTERNAL",
      message: isProd ? "Internal server error" : String(err?.message ?? err),
    },
  });
};
