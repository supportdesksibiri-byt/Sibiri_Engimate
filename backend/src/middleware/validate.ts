import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { badRequest } from "../lib/errors";

type Schemas = { body?: ZodType; query?: ZodType; params?: ZodType };

/** Zod validation on every route. Parsed values replace the raw ones (strips unknown keys). */
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, _res, next) => {
    for (const part of ["body", "query", "params"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (!result.success) {
        return next(
          badRequest(
            "Validation failed",
            result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
          ),
        );
      }
      // Express 5: req.query is a getter - define an own property instead of assigning.
      Object.defineProperty(req, part, {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    next();
  };
