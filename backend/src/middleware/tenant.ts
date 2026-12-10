import type { RequestHandler } from "express";
import { forbidden } from "../lib/errors";

/**
 * Tenant scoping (TDD 11.2): reads collegeId from the verified token and exposes it as req.tenantId.
 * Platform admins have no tenant and must pass `?collegeId=` explicitly.
 */
export const tenant: RequestHandler = (req, _res, next) => {
  if (req.user?.role === "platformAdmin") {
    req.tenantId = typeof req.query.collegeId === "string" ? req.query.collegeId : undefined;
    return next();
  }
  if (!req.user?.collegeId)
    return next(forbidden("Complete onboarding: no college linked to this account"));
  req.tenantId = req.user.collegeId;
  next();
};
