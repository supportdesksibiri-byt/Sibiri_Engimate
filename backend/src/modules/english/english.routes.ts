import { Router } from "express";
import { z } from "zod";
import { EnglishAttempt } from "#db";
import { objectIdSchema } from "#shared";
import { logger } from "../../config/logger";
import { aiPost, MODEL_TIMEOUT_MS } from "../../lib/aiClient";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError, badRequest, notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { takeQuestion } from "../ai/ai.service";
import { PROMPTS } from "./prompts";

const idParam = z.object({ id: objectIdSchema });
const attemptBody = z.object({
  promptId: z.string().max(60),
  answer: z.string().trim().min(10, "Write at least one full sentence").max(2000),
});

type Feedback = {
  score: number;
  corrected: string;
  mistakes: { wrong: string; right: string; why: string }[];
  tips: string[];
};

/** English practice with AI feedback (F-54). A user can only ever see their own attempts. */
export const englishRouter = Router();
englishRouter.use(auth);

const limiter = createLimiter({
  name: "english",
  windowMs: 60_000,
  limit: 4,
  key: (req) => req.user!.id,
});

englishRouter.get("/prompts", (_req, res) => void ok(res, PROMPTS));

/** Sends an answer for feedback. Counts as one of the day's AI questions. */
englishRouter.post(
  "/attempts",
  limiter,
  validate({ body: attemptBody }),
  asyncHandler(async (req, res) => {
    const { promptId, answer } = req.body as z.infer<typeof attemptBody>;
    const prompt = PROMPTS.find((p) => p.id === promptId);
    if (!prompt) throw badRequest("Choose one of the practice tasks");

    const userId = req.user!.id;
    const usage = await takeQuestion(userId);
    let feedback: Feedback;
    try {
      feedback = await aiPost<Feedback>(
        "/v1/english",
        { task: prompt.task, answer },
        { timeoutMs: MODEL_TIMEOUT_MS },
      );
    } catch (error) {
      await usage.refund();
      logger.warn({ err: (error as Error).message }, "english feedback failed");
      throw new AppError(503, "AI_UNAVAILABLE", "Could not check your answer. Try again.");
    }
    created(
      res,
      await EnglishAttempt.create({ userId, promptId, task: prompt.task, answer, ...feedback }),
    );
  }),
);

/** Past attempts, newest first, with the average score so improvement is visible. */
englishRouter.get(
  "/attempts",
  asyncHandler(async (req, res) => {
    const attempts = await EnglishAttempt.find({ userId: req.user!.id })
      .select("promptId task score createdAt")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const average = attempts.length
      ? Math.round((attempts.reduce((n, a) => n + a.score, 0) / attempts.length) * 10) / 10
      : null;
    ok(res, attempts, { count: attempts.length, average });
  }),
);

englishRouter.get(
  "/attempts/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const attempt = await EnglishAttempt.findOne({ _id: req.params.id, userId: req.user!.id })
      .select("-userId")
      .lean();
    if (!attempt) throw notFound("Attempt not found");
    ok(res, attempt);
  }),
);

englishRouter.delete(
  "/attempts/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const { deletedCount } = await EnglishAttempt.deleteOne({
      _id: req.params.id,
      userId: req.user!.id,
    });
    if (!deletedCount) throw notFound("Attempt not found");
    ok(res, { deleted: true });
  }),
);
