import type { ConnectionOptions } from "bullmq";
import { env } from "../config/env";

/** BullMQ needs maxRetriesPerRequest=null; give it its own connection options. */
export const bullConnection: ConnectionOptions = {
  url: env.REDIS_URL,
  maxRetriesPerRequest: null,
} as ConnectionOptions;
