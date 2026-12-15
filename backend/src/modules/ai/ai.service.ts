import { AiConversation, AiUsage, User } from "#db";
import { aiStream } from "../../lib/aiClient";
import { AppError, notFound } from "../../lib/errors";
import { logger } from "../../config/logger";
import { todayInIndia } from "../attendance/attendance.calc";

export const DAILY_LIMIT = 50;
/** Earlier messages sent along so follow-up questions make sense. */
const HISTORY = 6;
const MAX_MESSAGES = 100;

/** Takes one question from today's allowance. Atomic, so parallel requests cannot overshoot. */
export async function takeQuestion(userId: string) {
  const key = { userId, date: todayInIndia().date };
  await AiUsage.updateOne(key, { $setOnInsert: key }, { upsert: true }).catch((e) => {
    if (e?.code !== 11000) throw e; // another request created it first
  });
  const usage = await AiUsage.findOneAndUpdate(
    { ...key, count: { $lt: DAILY_LIMIT } },
    { $inc: { count: 1 } },
    { new: true },
  );
  if (!usage)
    throw new AppError(
      429,
      "AI_DAILY_LIMIT",
      `You have used all ${DAILY_LIMIT} questions for today. Try again tomorrow.`,
    );
  return {
    remaining: DAILY_LIMIT - usage.count,
    refund: () => AiUsage.updateOne(key, { $inc: { count: -1 } }),
  };
}

export const aiService = {
  async usage(userId: string) {
    const today = await AiUsage.findOne({ userId, date: todayInIndia().date }).lean();
    return { limit: DAILY_LIMIT, remaining: Math.max(DAILY_LIMIT - (today?.count ?? 0), 0) };
  },

  /** onToken gets each piece of the answer as soon as the model writes it. */
  async ask(
    userId: string,
    input: { question: string; conversationId?: string; language?: string },
    onToken: (token: string) => void,
  ) {
    const { question, conversationId, language } = input;
    const conversation = conversationId
      ? await AiConversation.findOne({ _id: conversationId, userId })
      : null;
    if (conversationId && !conversation) throw notFound("Conversation not found");
    const user = await User.findById(userId).select("language semester").lean();

    const usage = await takeQuestion(userId);
    let answer = "";
    try {
      const tokens = aiStream("/v1/chat/stream", {
        question,
        history: (conversation?.messages ?? [])
          .slice(-HISTORY)
          .map((m: { role: string; content: string }) => ({ role: m.role, content: m.content })),
        profile: {
          language: language ?? user?.language ?? "en",
          semester: user?.semester ?? null,
        },
      });
      for await (const token of tokens) {
        answer += token;
        onToken(token);
      }
      if (!answer.trim()) throw new Error("Empty answer");
    } catch (error) {
      await usage.refund(); // a failed question does not count
      logger.warn({ err: (error as Error).message }, "AI request failed");
      throw new AppError(
        503,
        "AI_UNAVAILABLE",
        "The AI is not available right now. Try again soon.",
      );
    }

    const messages = [
      { role: "user" as const, content: question, at: new Date() },
      { role: "assistant" as const, content: answer, at: new Date() },
    ];
    const saved = conversation
      ? await AiConversation.findOneAndUpdate(
          { _id: conversation._id },
          { $push: { messages: { $each: messages, $slice: -MAX_MESSAGES } } },
          { new: true },
        )
      : await AiConversation.create({ userId, title: question.slice(0, 80), messages });
    return { conversationId: String(saved!._id), remainingToday: usage.remaining };
  },

  list(userId: string) {
    return AiConversation.find({ userId })
      .select("title updatedAt")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();
  },

  async get(userId: string, id: string) {
    const conversation = await AiConversation.findOne({ _id: id, userId }).select("-userId").lean();
    if (!conversation) throw notFound("Conversation not found");
    return conversation;
  },

  async remove(userId: string, id: string) {
    const { deletedCount } = await AiConversation.deleteOne({ _id: id, userId });
    if (!deletedCount) throw notFound("Conversation not found");
  },
};
