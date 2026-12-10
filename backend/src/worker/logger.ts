import pino from "pino";
import { env, isProd } from "./env";

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: "worker" },
  redact: ["*.code", "*.password"],
  ...(isProd ? {} : { transport: { target: "pino-pretty", options: { colorize: true } } }),
});
