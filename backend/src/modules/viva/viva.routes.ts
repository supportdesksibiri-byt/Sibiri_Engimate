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

const body = z.object({
  experiment: z.string().trim().min(3, "Type the name of your experiment").max(120),
});

type Viva = { questions: { question: string; answer: string }[] };

/** Viva practice (F-25): likely examiner questions for one lab experiment. */
export const vivaRouter = Router();
vivaRouter.use(auth);

const limiter = createLimiter({
  name: "viva",
  windowMs: 60_000,
  limit: 4,
  key: (req) => req.user!.id,
});

/** Counts as one of the day's AI questions. Nothing is stored. */
vivaRouter.post(
  "/",
  limiter,
  validate({ body }),
  asyncHandler(async (req, res) => {
    const usage = await takeQuestion(req.user!.id);
    let viva: Viva;
    try {
      viva = await aiPost<Viva>("/v1/viva", req.body, { timeoutMs: MODEL_TIMEOUT_MS });
    } catch (error) {
      await usage.refund();
      logger.warn({ err: (error as Error).message }, "viva questions failed");
      throw new AppError(503, "AI_UNAVAILABLE", "Could not make the questions. Try again.");
    }
    ok(res, viva);
  }),
);
