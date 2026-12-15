import { Router } from "express";
import { z } from "zod";
import { LANGUAGES, objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { aiService as service } from "./ai.service";

const idParam = z.object({ id: objectIdSchema });
const askSchema = z.object({
  question: z.string().trim().min(2, "Type your question").max(2000),
  /** leave out to start a new chat */
  conversationId: objectIdSchema.optional(),
  /** answer language; defaults to the one in the profile */
  language: z.enum(LANGUAGES).optional(),
});

/** AI doubt solver (F-34). A user can only ever see their own chats. */
export const aiRouter = Router();
aiRouter.use(auth);

const askLimiter = createLimiter({
  name: "ai",
  windowMs: 60_000,
  limit: 6,
  key: (req) => req.user!.id,
});

/**
 * The reply arrives a piece at a time, one JSON object per line:
 * {"token"} many times, then {"done"} or {"error"}.
 * A problem before the first piece is an ordinary error response.
 */
aiRouter.post(
  "/ask",
  askLimiter,
  validate({ body: askSchema }),
  asyncHandler(async (req, res) => {
    const write = (part: object) => {
      if (res.destroyed) return; // they left; the answer is still saved to their chats
      if (!res.headersSent)
        res.writeHead(200, {
          "content-type": "application/x-ndjson; charset=utf-8",
          // stop compression and Nginx from holding the pieces back
          "cache-control": "no-cache, no-transform",
          "x-accel-buffering": "no",
        });
      res.write(JSON.stringify(part) + "\n");
    };
    try {
      const done = await service.ask(req.user!.id, req.body as z.infer<typeof askSchema>, (token) =>
        write({ token }),
      );
      write({ done });
    } catch (error) {
      if (!res.headersSent) throw error;
      const message = error instanceof AppError ? error.message : "Something went wrong.";
      write({ error: message });
    }
    res.end();
  }),
);

aiRouter.get(
  "/usage",
  asyncHandler(async (req, res) => ok(res, await service.usage(req.user!.id))),
);

aiRouter.get(
  "/conversations",
  asyncHandler(async (req, res) => ok(res, await service.list(req.user!.id))),
);

aiRouter.get(
  "/conversations/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) =>
    ok(res, await service.get(req.user!.id, req.params.id as string)),
  ),
);

aiRouter.delete(
  "/conversations/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    await service.remove(req.user!.id, req.params.id as string);
    ok(res, { deleted: true });
  }),
);
