import { Router } from "express";
import { dbState } from "#db";
import { redis } from "../../config/redis";
import { aiHealthy } from "../../lib/aiClient";

export const healthRouter = Router();

/** Liveness: process is up. Used by Docker/Uptime Kuma. */
healthRouter.get("/health", (_req, res) => res.json({ status: "ok", uptime: process.uptime() }));

/** Readiness: dependencies reachable. Load balancer pulls the replica out when this fails. */
healthRouter.get("/ready", async (_req, res) => {
  const checks = {
    mongo: dbState() === 1,
    redis: redis.status === "ready",
    ai: await aiHealthy(), // informational only - AI down must not take the API out of rotation
  };
  const ready = checks.mongo && checks.redis;
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "degraded", checks });
});
