import type { Types } from "mongoose";
import { CommunityAnswer, CommunityQuestion, User } from "#db";

type Stored = {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  voterIds: Types.ObjectId[];
  reporterIds: Types.ObjectId[];
  voteCount: number;
  createdAt: Date;
};
export type StoredQuestion = Stored & {
  title: string;
  details: string;
  topic: string;
  answerCount: number;
  reportCount: number;
  acceptedAnswerId?: Types.ObjectId | null;
};
export type StoredAnswer = Stored & {
  questionId: Types.ObjectId;
  text: string;
  reportCount: number;
};

export type Author = { name: string; about: string };

/** Names to show beside posts. Only the name and "Semester 3" / "Teacher": nothing private. */
export async function authorsOf(posts: { userId: Types.ObjectId }[]) {
  const users = await User.find({ _id: { $in: posts.map((p) => p.userId) } })
    .select("name role semester semesterOther")
    .lean();
  const byId = new Map<string, Author>(
    users.map((u) => [
      String(u._id),
      {
        name: u.name,
        about:
          u.role === "teacher"
            ? "Teacher"
            : u.role === "platformAdmin"
              ? "Admin"
              : u.semester
                ? `Semester ${u.semester}`
                : u.semesterOther || "Student",
      },
    ]),
  );
  return (userId: Types.ObjectId): Author =>
    byId.get(String(userId)) ?? { name: "Former member", about: "Left EngiMate" };
}

/** What a reader may know about a post: whether it is theirs, and what they did with it. */
const forReader = (post: Stored, me: string) => ({
  _id: String(post._id),
  createdAt: post.createdAt,
  votes: post.voteCount,
  voted: post.voterIds.some((id) => String(id) === me),
  reported: post.reporterIds.some((id) => String(id) === me),
  mine: String(post.userId) === me,
});

export const questionView = (q: StoredQuestion, author: Author, me: string) => ({
  ...forReader(q, me),
  title: q.title,
  details: q.details,
  topic: q.topic,
  answerCount: q.answerCount,
  author,
});

export const answerView = (
  a: StoredAnswer,
  author: Author,
  me: string,
  acceptedId?: Types.ObjectId | null,
) => ({
  ...forReader(a, me),
  text: a.text,
  accepted: String(a._id) === String(acceptedId),
  author,
});

/** Deleting a question takes its answers with it. Returns false when there was none. */
export async function removeQuestion(filter: { _id: string; userId?: string }) {
  const { deletedCount } = await CommunityQuestion.deleteOne(filter);
  if (deletedCount) await CommunityAnswer.deleteMany({ questionId: filter._id });
  return deletedCount > 0;
}

/** Deleting an answer keeps the question's count and "helpful" mark correct. */
export async function removeAnswer(filter: { _id: string; userId?: string }) {
  const answer = await CommunityAnswer.findOneAndDelete(filter).lean();
  if (!answer) return false;
  await CommunityQuestion.updateOne({ _id: answer.questionId }, { $inc: { answerCount: -1 } });
  await CommunityQuestion.updateOne(
    { _id: answer.questionId, acceptedAnswerId: answer._id },
    { acceptedAnswerId: null },
  );
  return true;
}
