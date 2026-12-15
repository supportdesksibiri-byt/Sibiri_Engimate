import { Router } from "express";
import { z } from "zod";
import { Branch, CareerPlan, User } from "#db";
import { logger } from "../../config/logger";
import { aiPost, MODEL_TIMEOUT_MS } from "../../lib/aiClient";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { takeQuestion } from "../ai/ai.service";

const body = z.object({ goal: z.string().trim().max(100).default("") });

type Roadmap = {
  years: { year: number; skills: string[]; projects: string[]; prepare: string[] }[];
};

/** Career roadmap by branch (F-68). A user can only ever see their own. */
export const careerRouter = Router();
careerRouter.use(auth);

const limiter = createLimiter({
  name: "career",
  windowMs: 60_000,
  limit: 3,
  key: (req) => req.user!.id,
});

careerRouter.get(
  "/",
  asyncHandler(async (req, res) =>
    ok(res, await CareerPlan.findOne({ userId: req.user!.id }).lean()),
  ),
);

/** The branch comes from the profile. Counts as one of the day's AI questions. */
careerRouter.post(
  "/",
  limiter,
  validate({ body }),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const { goal } = req.body as z.infer<typeof body>;
    const user = await User.findById(userId).select("branchId branchOther").lean();
    const listed = user?.branchId
      ? await Branch.findById(user.branchId).select("name").lean()
      : null;
    const branch = listed?.name ?? user?.branchOther;
    if (!branch) throw new AppError(400, "NO_BRANCH", "Add your branch in Settings first.");

    const usage = await takeQuestion(userId);
    let roadmap: Roadmap;
    try {
      roadmap = await aiPost<Roadmap>(
        "/v1/roadmap",
        { branch, goal },
        { timeoutMs: MODEL_TIMEOUT_MS },
      );
    } catch (error) {
      await usage.refund();
      logger.warn({ err: (error as Error).message }, "career roadmap failed");
      throw new AppError(503, "AI_UNAVAILABLE", "Could not make your plan. Try again.");
    }
    const plan = await CareerPlan.findOneAndUpdate(
      { userId },
      { $set: { branch, goal, years: roadmap.years } },
      { new: true, upsert: true },
    ).lean();
    ok(res, plan);
  }),
);
