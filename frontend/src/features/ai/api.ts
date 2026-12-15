import { api } from "@/lib/api";

export type Message = { role: "user" | "assistant"; content: string };
export type Chat = { _id: string; title: string };
export type Language = "en" | "bn" | "hi";
type Done = { conversationId: string; remainingToday: number };

const CUT_OFF = "The answer stopped early. Please ask again.";

/** Reads the reply as it arrives, one JSON object per line. */
async function ask(
  input: { question: string; conversationId?: string; language: Language },
  onToken: (token: string) => void,
): Promise<Done & { answer: string }> {
  const res = await api.stream("/me/ai/ask", { method: "POST", json: input });
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  let answer = "";
  for (;;) {
    const { value, done } = await reader.read().catch(() => {
      throw new Error(CUT_OFF); // the connection dropped
    });
    if (done) throw new Error(CUT_OFF);
    const lines = (rest + decoder.decode(value, { stream: true })).split("\n");
    rest = lines.pop()!; // the last line may not have fully arrived
    for (const line of lines) {
      const part = JSON.parse(line) as { token?: string; done?: Done; error?: string };
      if (part.done) return { ...part.done, answer };
      if (part.token === undefined) throw new Error(part.error ?? CUT_OFF);
      answer += part.token;
      onToken(part.token);
    }
  }
}

export const aiApi = {
  usage: () => api.request<{ limit: number; remaining: number }>("/me/ai/usage"),
  chats: () => api.request<Chat[]>("/me/ai/conversations"),
  chat: (id: string) => api.request<Chat & { messages: Message[] }>(`/me/ai/conversations/${id}`),
  remove: (id: string) => api.request(`/me/ai/conversations/${id}`, { method: "DELETE" }),
  ask,
};
