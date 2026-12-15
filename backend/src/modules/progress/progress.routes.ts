import { Router } from "express";
import { z } from "zod";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { progressService as service, type TopicStatus } from "./progress.service";

const idParam = z.object({ id: objectIdSchema });
const statusBody = z.object({ status: z.enum(["not_started", "learning", "done"]) });

/** Syllabus progress (F-13). A user can only ever read and change their own. */
export const progressRouter = Router();
progressRouter.use(auth);

progressRouter.get(
  "/",
  asyncHandler(async (req, res) => ok(res, await service.overview(req.user!.id))),
);

progressRouter.get(
  "/subjects/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) =>
    ok(res, await service.forSubject(req.user!.id, req.params.id as string)),
  ),
);

progressRouter.put(
  "/topics/:id",
  validate({ params: idParam, body: statusBody }),
  asyncHandler(async (req, res) => {
    const { status } = req.body as { status: TopicStatus };
    ok(res, await service.setTopicStatus(req.user!.id, req.params.id as string, status));
  }),
);
