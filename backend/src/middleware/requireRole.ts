import type { RequestHandler } from "express";
import type { Role } from "#shared";
import { forbidden, unauthorized } from "../lib/errors";

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
