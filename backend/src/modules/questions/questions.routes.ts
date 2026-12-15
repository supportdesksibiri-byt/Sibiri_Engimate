import { Router } from "express";
import { z } from "zod";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import * as s from "./questions.schemas";
import { questionsService as service } from "./questions.service";

const idParam = z.object({ id: objectIdSchema });

/** Browsing previous year questions (F-27): any signed-in user. */
export const questionsRouter = Router();

questionsRouter.get(
  "/subjects/:id/questions",
  auth,
  validate({ params: idParam, query: s.questionQuerySchema }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as z.infer<typeof s.questionQuerySchema>;
    const { items, meta } = await service.list(req.params.id as string, query);
    ok(res, items, meta);
  }),
);

questionsRouter.get(
  "/subjects/:id/question-filters",
  auth,
  validate({ params: idParam }),
  asyncHandler(async (req, res) => ok(res, await service.filters(req.params.id as string))),
);

/** Adding and correcting questions: platform admin only. */
export const questionsAdminRouter = Router();
const admin = [auth, requireRole("platformAdmin")];

questionsAdminRouter.post(
  "/",
  ...admin,
  validate({ body: s.paperSchema }),
  asyncHandler(async (req, res) => {
    const result = await service.addPaper(req.body);
    audit(req, "questions.paper.add", { type: "subject", id: req.body.subjectId }, result);
    created(res, result);
  }),
);

questionsAdminRouter.patch(
  "/:id",
  ...admin,
  validate({ params: idParam, body: s.questionUpdateSchema }),
  asyncHandler(async (req, res) => {
    const id = req.params.id as string;
    const question = await service.update(id, req.body);
    audit(req, "questions.update", { type: "question", id }, req.body);
    ok(res, question);
  }),
);

questionsAdminRouter.delete(
  "/:id",
  ...admin,
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const id = req.params.id as string;
    await service.remove(id);
    audit(req, "questions.delete", { type: "question", id });
    ok(res, { deleted: true });
  }),
);
