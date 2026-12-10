import { env } from "../config/env";
import { AppError } from "./errors";

/** Thin internal client for the FastAPI AI service. The service is never public (TDD 2). */
export async function aiPost<T>(
  path: string,
  body: unknown,
  opts: { timeoutMs?: number } = {},
): Promise<T> {
  const res = await fetch(`${env.AI_SERVICE_URL}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.AI_SERVICE_TOKEN}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000),
  });
  if (!res.ok)
    throw new AppError(502, "AI_UNAVAILABLE", "AI service is busy. Please try again in a minute.");
  return (await res.json()) as T;
}

export async function aiHealthy(): Promise<boolean> {
  try {
    const res = await fetch(`${env.AI_SERVICE_URL}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}
