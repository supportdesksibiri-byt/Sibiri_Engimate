import { AuditLog } from "#db";
import type { Request } from "express";
import { logger } from "../config/logger";

/** Fire-and-forget audit trail for logins, role/grade changes, deletions, admin actions (TDD 11.3). */
export function audit(
  req: Request,
  action: string,
  target?: { type: string; id: string },
  meta?: unknown,
) {
  AuditLog.create({
    actorId: req.user?.id,
    action,
    targetType: target?.type,
    targetId: target?.id,
    ip: req.ip,
    meta,
  }).catch((err) => logger.warn({ err: err.message, action }, "audit write failed"));
}
