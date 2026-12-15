import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { metricsHandler, metricsMiddleware } from "./middleware/metrics";
import { globalLimiter } from "./middleware/rateLimit";
import { requestId } from "./middleware/requestId";
import { sanitize } from "./middleware/sanitize";
import { v1Router } from "./modules";
import { healthRouter } from "./modules/health/health.routes";
import { buildOpenApi } from "./openapi/registry";

/** Pure app factory - no I/O at import time, so tests can use supertest without a database. */
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY); // behind Nginx / load balancer

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).id,
      serializers: {
        req(req) {
          const callback = "/api/v1/auth/google/callback";
          return req.url.startsWith(`${callback}?`)
            ? { ...req, url: callback, query: undefined }
            : req;
        },
      },
      autoLogging: { ignore: (req) => req.url === "/health" },
    }),
  );
  app.use(helmet());
  const origins = [env.PUBLIC_WEB_URL, ...env.CORS_ORIGINS.split(",").filter(Boolean)];
  app.use(cors({ origin: origins, credentials: true, maxAge: 600 }));
  app.use(compression());

  // Probes + metrics sit before rate limiting and body parsing. Nginx must not expose /metrics publicly.
  app.use(healthRouter);
  if (env.ENABLE_METRICS) {
    app.use(metricsMiddleware);
    app.get("/metrics", metricsHandler);
  }

  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(sanitize);

  if (env.ENABLE_SWAGGER) {
    const doc = buildOpenApi();
    app.get("/api/docs.json", (_req, res) => res.json(doc));
    app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(doc));
  }

  app.use("/api/v1", globalLimiter, v1Router);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
