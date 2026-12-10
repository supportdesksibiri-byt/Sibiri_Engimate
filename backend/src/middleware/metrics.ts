import type { RequestHandler } from "express";
import client from "prom-client";

client.collectDefaultMetrics({ prefix: "engimeet_api_" });

const httpDuration = new client.Histogram({
  name: "engimeet_api_http_request_duration_seconds",
  help: "HTTP request duration",
  labelNames: ["method", "route", "status"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

export const metricsMiddleware: RequestHandler = (req, res, next) => {
  const end = httpDuration.startTimer();
  res.on("finish", () => {
    const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : "unmatched";
    end({ method: req.method, route, status: res.statusCode });
  });
  next();
};

export const metricsHandler: RequestHandler = async (_req, res) => {
  res.setHeader("content-type", client.register.contentType);
  res.end(await client.register.metrics());
};
