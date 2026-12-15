import { afterEach, describe, expect, it, vi } from "vitest";
import { aiStream } from "../src/lib/aiClient";

/** The AI service, replying in the given network chunks. */
const reply = (...chunks: string[]) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      const body = new ReadableStream({
        start(controller) {
          for (const c of chunks) controller.enqueue(new TextEncoder().encode(c));
          controller.close();
        },
      });
      return new Response(body);
    }),
  );

const read = async () => {
  const got: string[] = [];
  for await (const token of aiStream("/v1/chat/stream", {})) got.push(token);
  return got;
};

describe("AI answer stream", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("joins lines split across chunks", async () => {
    reply('{"token":"Hel', 'lo"}\n{"token":" there"}\n{"do', 'ne":true}\n');
    expect(await read()).toEqual(["Hello", " there"]);
  });

  it("fails when the model reports an error", async () => {
    reply('{"token":"Half"}\n{"error":"cut off"}\n');
    await expect(read()).rejects.toThrow("cut off");
  });

  it("fails when the answer just stops", async () => {
    reply('{"token":"Half"}\n');
    await expect(read()).rejects.toThrow("stopped early");
  });
});
