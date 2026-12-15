import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { aiApi } from "./api";

vi.mock("@/lib/api", () => ({ api: { stream: vi.fn() } }));

/** The server, replying in the given network chunks. */
const reply = (...chunks: string[]) =>
  vi.mocked(api.stream).mockResolvedValue(
    new Response(
      new ReadableStream({
        start(controller) {
          for (const c of chunks) controller.enqueue(new TextEncoder().encode(c));
          controller.close();
        },
      }),
    ),
  );

const ask = (onToken = vi.fn()) => aiApi.ask({ question: "Hi?", language: "en" }, onToken);

describe("reading a streamed answer", () => {
  beforeEach(() => vi.clearAllMocks());

  it("joins lines split across chunks", async () => {
    reply(
      '{"token":"Hel',
      'lo"}\n{"token":" there"}\n{"done":{"conversationId":"c1",',
      '"remainingToday":3}}\n',
    );
    const onToken = vi.fn();
    expect(await ask(onToken)).toEqual({
      answer: "Hello there",
      conversationId: "c1",
      remainingToday: 3,
    });
    expect(onToken.mock.calls).toEqual([["Hello"], [" there"]]);
  });

  it("fails with the server's message", async () => {
    reply('{"token":"Half"}\n{"error":"The AI is not available right now."}\n');
    await expect(ask()).rejects.toThrow("not available");
  });

  it("fails when the answer just stops", async () => {
    reply('{"token":"Half"}\n');
    await expect(ask()).rejects.toThrow("stopped early");
  });
});
