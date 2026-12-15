import { Router, type Request } from "express";
import type { Model } from "mongoose";
import { z } from "zod";
import { COMMUNITY_TOPICS, CommunityAnswer, CommunityQuestion } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { forbidden, notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import {
  answerView,
  authorsOf,
  questionView,
  removeAnswer,
  removeQuestion,
  type StoredAnswer,
  type StoredQuestion,
} from "./community.service";

const PAGE_SIZE = 20;
const MAX_ANSWERS = 100;

const idParam = z.object({ id: objectIdSchema });
const listQuery = z.object({
  view: z.enum(["new", "top", "open", "mine"]).default("new"),
  topic: z.enum(COMMUNITY_TOPICS).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
const questionBody = z.object({
  title: z.string().trim().min(10, "Write at least 10 characters").max(160),
  details: z.string().trim().max(2000).default(""),
  topic: z.enum(COMMUNITY_TOPICS),
});
const answerBody = z.object({
  text: z.string().trim().min(5, "Write at least 5 characters").max(2000),
});
const voteBody = z.object({ voted: z.boolean() });
const acceptBody = z.object({ answerId: objectIdSchema.nullable() });

/** Questions and answers between signed-in users (F-64, F-65). */
export const communityRouter = Router();
communityRouter.use(auth);

const perUser = (name: string, minutes: number, limit: number) =>
  createLimiter({
    name: `community-${name}`,
    windowMs: minutes * 60_000,
    limit,
    key: (req) => req.user!.id,
  });
const askLimiter = perUser("ask", 10, 5);
const answerLimiter = perUser("answer", 10, 20);
const voteLimiter = perUser("vote", 1, 60);
const reportLimiter = perUser("report", 60, 20);

const paramId = (req: Request) => req.params.id as string;

communityRouter.get(
  "/questions",
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const me = req.user!.id;
    const { view, topic, q, page } = req.query as unknown as z.infer<typeof listQuery>;
    const pattern = q?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = {
      ...(topic && { topic }),
      ...(view === "open" && { answerCount: 0 }),
      ...(view === "mine" && { userId: me }),
      ...(pattern && {
        $or: [
          { title: { $regex: pattern, $options: "i" } },
          { details: { $regex: pattern, $options: "i" } },
        ],
      }),
    };
    // one extra row tells us whether there is another page
    const rows = await CommunityQuestion.find(filter)
      .sort(view === "top" ? { voteCount: -1, createdAt: -1 } : { createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE + 1)
      .lean<StoredQuestion[]>();
    const shown = rows.slice(0, PAGE_SIZE);
    const author = await authorsOf(shown);
    ok(res, {
      items: shown.map((row) => questionView(row, author(row.userId), me)),
      hasMore: rows.length > PAGE_SIZE,
    });
  }),
);

communityRouter.post(
  "/questions",
  askLimiter,
  validate({ body: questionBody }),
  asyncHandler(async (req, res) => {
    const question = await CommunityQuestion.create({
      ...(req.body as z.infer<typeof questionBody>),
      userId: req.user!.id,
    });
    created(res, { _id: String(question._id) });
  }),
);

communityRouter.get(
  "/questions/:id/answers",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const me = req.user!.id;
    const question = await CommunityQuestion.findById(paramId(req))
      .select("acceptedAnswerId")
      .lean();
    if (!question) throw notFound("Question not found");
    const rows = await CommunityAnswer.find({ questionId: question._id })
      .sort({ voteCount: -1, createdAt: 1 })
      .limit(MAX_ANSWERS)
      .lean<StoredAnswer[]>();
    const author = await authorsOf(rows);
    const answers = rows.map((row) =>
      answerView(row, author(row.userId), me, question.acceptedAnswerId),
    );
    // the helpful one first; the rest stay in vote order
    ok(
      res,
      answers.sort((a, b) => Number(b.accepted) - Number(a.accepted)),
    );
  }),
);

communityRouter.post(
  "/questions/:id/answers",
  answerLimiter,
  validate({ params: idParam, body: answerBody }),
  asyncHandler(async (req, res) => {
    const questionId = paramId(req);
    if (!(await CommunityQuestion.exists({ _id: questionId })))
      throw notFound("Question not found");
    const answer = await CommunityAnswer.create({
      ...(req.body as z.infer<typeof answerBody>),
      questionId,
      userId: req.user!.id,
    });
    await CommunityQuestion.updateOne({ _id: questionId }, { $inc: { answerCount: 1 } });
    created(res, { _id: String(answer._id) });
  }),
);

/** The person who asked marks one answer as helpful, or takes the mark away. */
communityRouter.put(
  "/questions/:id/accepted",
  validate({ params: idParam, body: acceptBody }),
  asyncHandler(async (req, res) => {
    const { answerId } = req.body as z.infer<typeof acceptBody>;
    const question = await CommunityQuestion.findById(paramId(req)).select("userId").lean();
    if (!question) throw notFound("Question not found");
    if (String(question.userId) !== req.user!.id)
      throw forbidden("Only the person who asked can mark an answer");
    if (answerId && !(await CommunityAnswer.exists({ _id: answerId, questionId: question._id })))
      throw notFound("Answer not found");
    await CommunityQuestion.updateOne({ _id: question._id }, { acceptedAnswerId: answerId });
    ok(res, { answerId });
  }),
);

// Voting and reporting work the same way for questions and answers.
for (const [path, model, label] of [
  ["questions", CommunityQuestion, "Question"],
  ["answers", CommunityAnswer, "Answer"],
] as const) {
  // the two models share these fields; the cast lets one handler serve both
  const posts = model as unknown as Model<{
    userId: unknown;
    voterIds: unknown[];
    voteCount: number;
    reporterIds: unknown[];
    reportCount: number;
  }>;

  const othersPost = async (req: Request) => {
    const post = await posts.findById(paramId(req)).select("userId").lean();
    if (!post) throw notFound(`${label} not found`);
    if (String(post.userId) === req.user!.id) throw forbidden("This is your own post");
  };

  communityRouter.put(
    `/${path}/:id/vote`,
    voteLimiter,
    validate({ params: idParam, body: voteBody }),
    asyncHandler(async (req, res) => {
      await othersPost(req);
      const me = req.user!.id;
      const { voted } = req.body as z.infer<typeof voteBody>;
      // the filter makes it count once, even if two clicks arrive together
      await posts.updateOne(
        { _id: paramId(req), voterIds: voted ? { $ne: me } : me },
        {
          ...(voted ? { $push: { voterIds: me } } : { $pull: { voterIds: me } }),
          $inc: { voteCount: voted ? 1 : -1 },
        },
      );
      const post = await posts.findById(paramId(req)).select("voteCount").lean();
      ok(res, { voted, votes: post?.voteCount ?? 0 });
    }),
  );

  communityRouter.post(
    `/${path}/:id/report`,
    reportLimiter,
    validate({ params: idParam }),
    asyncHandler(async (req, res) => {
      await othersPost(req);
      const me = req.user!.id;
      await posts.updateOne(
        { _id: paramId(req), reporterIds: { $ne: me } },
        { $push: { reporterIds: me }, $inc: { reportCount: 1 } },
      );
      ok(res, { reported: true });
    }),
  );
}

communityRouter.delete(
  "/questions/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    if (!(await removeQuestion({ _id: paramId(req), userId: req.user!.id })))
      throw notFound("Question not found");
    ok(res, { deleted: true });
  }),
);

communityRouter.delete(
  "/answers/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    if (!(await removeAnswer({ _id: paramId(req), userId: req.user!.id })))
      throw notFound("Answer not found");
    ok(res, { deleted: true });
  }),
);
