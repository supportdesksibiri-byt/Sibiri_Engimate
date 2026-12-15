import { Router } from "express";
import { z } from "zod";
import { logger } from "../../config/logger";
import { aiPost, MODEL_TIMEOUT_MS } from "../../lib/aiClient";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { takeQuestion } from "../ai/ai.service";

const checkBody = z.object({
  kind: z.enum(["assignment", "report", "email"]),
  text: z.string().trim().min(30, "Write at least a few sentences").max(4000),
});

type Review = {
  summary: string;
  fixes: { wrong: string; right: string; why: string }[];
  suggestions: string[];
};

/** Writing check (F-52): finds mistakes and suggests improvements, but never writes the work. */
export const writingRouter = Router();
writingRouter.use(auth);

const limiter = createLimiter({
  name: "writing",
  windowMs: 60_000,
  limit: 4,
  key: (req) => req.user!.id,
});

/** Counts as one of the day's AI questions. The student's text is not stored. */
writingRouter.post(
  "/check",
  limiter,
  validate({ body: checkBody }),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof checkBody>;
    const usage = await takeQuestion(req.user!.id);
    let review: Review;
    try {
      review = await aiPost<Review>("/v1/writing", body, { timeoutMs: MODEL_TIMEOUT_MS });
    } catch (error) {
      await usage.refund();
      logger.warn({ err: (error as Error).message }, "writing check failed");
      throw new AppError(503, "AI_UNAVAILABLE", "Could not check your writing. Try again.");
    }
    ok(res, review);
  }),
);
