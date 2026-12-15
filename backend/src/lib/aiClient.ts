import { env } from "../config/env";
import { AppError } from "./errors";

/** For calls that wait on the model. Must be longer than the AI service's own limit. */
export const MODEL_TIMEOUT_MS = 330_000;

/** Thin internal client for the FastAPI AI service. The service is never public (TDD 2). */
async function send(path: string, body: unknown, timeoutMs: number) {
  const res = await fetch(`${env.AI_SERVICE_URL}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.AI_SERVICE_TOKEN}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok)
    throw new AppError(502, "AI_UNAVAILABLE", "AI service is busy. Please try again in a minute.");
  return res;
}

export async function aiPost<T>(
  path: string,
  body: unknown,
  opts: { timeoutMs?: number } = {},
): Promise<T> {
  const res = await send(path, body, opts.timeoutMs ?? 30_000);
  return (await res.json()) as T;
}

/**
 * An answer sent as it is written: one JSON object per line, ending with {"done": true}.
 * Throws if it stops any other way, so half an answer is never taken for a whole one.
 */
export async function* aiStream(path: string, body: unknown): AsyncGenerator<string> {
  const res = await send(path, body, MODEL_TIMEOUT_MS);
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of res.body!) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = lines.pop()!; // the last line may not have fully arrived
    for (const line of lines) {
      const part = JSON.parse(line) as { token?: string; done?: boolean; error?: string };
      if (part.done) return;
      if (part.token === undefined) throw new Error(part.error ?? "Unexpected reply");
      yield part.token;
    }
  }
  throw new Error("The answer stopped early");
}

export async function aiHealthy(): Promise<boolean> {
  try {
    const res = await fetch(`${env.AI_SERVICE_URL}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}
