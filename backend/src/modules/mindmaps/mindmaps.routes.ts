import { Router } from "express";
import { z } from "zod";
import { MindMap, User } from "#db";
import { objectIdSchema } from "#shared";
import { logger } from "../../config/logger";
import { aiPost, MODEL_TIMEOUT_MS } from "../../lib/aiClient";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError, notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { takeQuestion } from "../ai/ai.service";

/** Saved mind maps per user, so one account cannot fill the database. */
const MAX_SAVED = 100;

const idParam = z.object({ id: objectIdSchema });
const topicBody = z.object({ topic: z.string().trim().min(2, "Type a topic").max(200) });
const branch = z.object({
  title: z.string().trim().min(1).max(100),
  points: z.array(z.string().trim().min(1).max(160)).max(10),
});
const updateBody = z
  .object({ title: z.string().trim().min(1).max(120), branches: z.array(branch).min(1).max(12) })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

type Generated = { title: string; branches: z.infer<typeof branch>[] };

/** AI mind maps (F-36). A user can only ever see their own. */
export const mindMapsRouter = Router();
mindMapsRouter.use(auth);

const limiter = createLimiter({
  name: "mindmap",
  windowMs: 60_000,
  limit: 4,
  key: (req) => req.user!.id,
});

/** Makes a mind map with the AI and saves it. Counts as one of the day's AI questions. */
mindMapsRouter.post(
  "/",
  limiter,
  validate({ body: topicBody }),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const { topic } = req.body as z.infer<typeof topicBody>;
    if ((await MindMap.countDocuments({ userId })) >= MAX_SAVED)
      throw new AppError(409, "LIMIT_REACHED", "Delete an old mind map before making a new one");
    const user = await User.findById(userId).select("language").lean();

    const usage = await takeQuestion(userId);
    let map: Generated;
    try {
      map = await aiPost<Generated>(
        "/v1/mindmap",
        { topic, language: user?.language ?? "en" },
        { timeoutMs: MODEL_TIMEOUT_MS },
      );
    } catch (error) {
      await usage.refund();
      logger.warn({ err: (error as Error).message }, "mind map generation failed");
      throw new AppError(503, "AI_UNAVAILABLE", "Could not make the mind map. Try again.");
    }
    created(res, await MindMap.create({ userId, title: map.title, branches: map.branches }));
  }),
);

mindMapsRouter.get(
  "/",
  asyncHandler(async (req, res) =>
    ok(
      res,
      await MindMap.find({ userId: req.user!.id })
        .select("title updatedAt")
        .sort({ updatedAt: -1 })
        .lean(),
    ),
  ),
);

mindMapsRouter.get(
  "/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const map = await MindMap.findOne({ _id: req.params.id, userId: req.user!.id }).lean();
    if (!map) throw notFound("Mind map not found");
    ok(res, map);
  }),
);

/** Students can correct or extend what the AI wrote. */
mindMapsRouter.patch(
  "/:id",
  validate({ params: idParam, body: updateBody }),
  asyncHandler(async (req, res) => {
    const map = await MindMap.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      { $set: req.body as z.infer<typeof updateBody> },
      { new: true },
    ).lean();
    if (!map) throw notFound("Mind map not found");
    ok(res, map);
  }),
);

mindMapsRouter.delete(
  "/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const { deletedCount } = await MindMap.deleteOne({ _id: req.params.id, userId: req.user!.id });
    if (!deletedCount) throw notFound("Mind map not found");
    ok(res, { deleted: true });
  }),
);
