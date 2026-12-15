import { Router } from "express";
import { z } from "zod";
import { CommunityAnswer, CommunityQuestion } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import {
  authorsOf,
  removeAnswer,
  removeQuestion,
  type StoredAnswer,
  type StoredQuestion,
} from "./community.service";

const postParam = z.object({ kind: z.enum(["questions", "answers"]), id: objectIdSchema });
type PostParam = z.infer<typeof postParam>;

/** Reported community posts: the platform admin removes them or keeps them. */
export const communityAdminRouter = Router();
communityAdminRouter.use(auth, requireRole("platformAdmin"));

communityAdminRouter.get(
  "/reports",
  asyncHandler(async (_req, res) => {
    const reported = { reportCount: { $gt: 0 } };
    const [questions, answers] = await Promise.all([
      CommunityQuestion.find(reported).sort({ reportCount: -1 }).limit(50).lean<StoredQuestion[]>(),
      CommunityAnswer.find(reported).sort({ reportCount: -1 }).limit(50).lean<StoredAnswer[]>(),
    ]);
    // an answer makes little sense without the question it replies to
    const parents = await CommunityQuestion.find({ _id: { $in: answers.map((a) => a.questionId) } })
      .select("title")
      .lean<{ _id: unknown; title: string }[]>();
    const titles = new Map(parents.map((p) => [String(p._id), p.title]));
    const author = await authorsOf([...questions, ...answers]);
    const posts = [
      ...questions.map((q) => ({
        kind: "questions" as const,
        _id: String(q._id),
        title: q.title,
        text: q.details,
        reports: q.reportCount,
        createdAt: q.createdAt,
        author: author(q.userId),
      })),
      ...answers.map((a) => ({
        kind: "answers" as const,
        _id: String(a._id),
        title: titles.get(String(a.questionId)) ?? "",
        text: a.text,
        reports: a.reportCount,
        createdAt: a.createdAt,
        author: author(a.userId),
      })),
    ];
    ok(
      res,
      posts.sort((a, b) => b.reports - a.reports),
    );
  }),
);

communityAdminRouter.delete(
  "/:kind/:id",
  validate({ params: postParam }),
  asyncHandler(async (req, res) => {
    const { kind, id } = req.params as unknown as PostParam;
    const removed = await (kind === "questions" ? removeQuestion : removeAnswer)({ _id: id });
    if (!removed) throw notFound("Post not found");
    audit(req, "community.remove", { type: kind, id });
    ok(res, { deleted: true });
  }),
);

/** Nothing wrong with it: clears the reports so it leaves the list. */
communityAdminRouter.delete(
  "/:kind/:id/reports",
  validate({ params: postParam }),
  asyncHandler(async (req, res) => {
    const { kind, id } = req.params as unknown as PostParam;
    const clear = { reporterIds: [], reportCount: 0 };
    const { matchedCount } =
      kind === "questions"
        ? await CommunityQuestion.updateOne({ _id: id }, clear)
        : await CommunityAnswer.updateOne({ _id: id }, clear);
    if (!matchedCount) throw notFound("Post not found");
    audit(req, "community.keep", { type: kind, id });
    ok(res, { kept: true });
  }),
);
