import type { RequestHandler } from "express";
import { unauthorized } from "../lib/errors";
import { verifyAccessToken } from "../lib/tokens";

/** Server-side auth middleware (SRS 3.3). Access token comes in the Authorization header. */
export const auth: RequestHandler = (req, _res, next) => {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) return next(unauthorized());
  const claims = verifyAccessToken(header.slice(7));
  req.user = { id: claims.sub, role: claims.role, collegeId: claims.collegeId };
  next();
};
