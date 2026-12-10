import mongoose from "mongoose";

export type ConnectOptions = { uri: string; maxPoolSize?: number; appName?: string };

/** One shared connection config for api + worker. Pool sized for high concurrency. */
export async function connectDb({ uri, maxPoolSize = 50, appName = "engimeet" }: ConnectOptions) {
  mongoose.set("strictQuery", true);
  mongoose.set("autoIndex", process.env.NODE_ENV !== "production"); // build indexes via migration/seed in prod
  await mongoose.connect(uri, {
    maxPoolSize,
    minPoolSize: 5,
    serverSelectionTimeoutMS: 10_000,
    socketTimeoutMS: 45_000,
    retryWrites: true,
    appName,
  });
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

/** 1 = connected. Used by readiness probes. */
export const dbState = () => mongoose.connection.readyState;
