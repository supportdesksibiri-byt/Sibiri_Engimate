import { Types } from "mongoose";
import { Subject, Topic, TopicProgress, User } from "#db";
import { notFound } from "../../lib/errors";

export type TopicStatus = "not_started" | "learning" | "done";

export function summarise(total: number, done: number, learning: number) {
  return {
    total,
    done,
    learning,
    notStarted: Math.max(total - done - learning, 0),
    // Rounded down, so 100% only ever means every topic is done.
    percent: total ? Math.floor((done / total) * 100) : 0,
  };
}

export const progressService = {
  async setTopicStatus(userId: string, topicId: string, status: TopicStatus) {
    const topic = await Topic.findById(topicId).select("subjectId").lean();
    if (!topic) throw notFound("Topic not found");
    if (status === "not_started") {
      await TopicProgress.deleteOne({ userId, topicId });
    } else {
      const done = status === "done";
      await TopicProgress.updateOne(
        { userId, topicId },
        {
          $set: { status, subjectId: topic.subjectId, ...(done && { completedAt: new Date() }) },
          ...(!done && { $unset: { completedAt: 1 } }),
        },
        { upsert: true },
      );
    }
    return { topicId, status };
  },

  /** Totals for one subject plus the status of every topic the student has started. */
  async forSubject(userId: string, subjectId: string) {
    if (!(await Subject.exists({ _id: subjectId }))) throw notFound("Subject not found");
    const [total, entries] = await Promise.all([
      Topic.countDocuments({ subjectId }),
      TopicProgress.find({ userId, subjectId }).select("topicId status").lean(),
    ]);
    const count = (status: string) => entries.filter((e) => e.status === status).length;
    return {
      subjectId,
      ...summarise(total, count("done"), count("learning")),
      topics: Object.fromEntries(entries.map((e) => [String(e.topicId), e.status])),
    };
  },

  /** Every subject of the student's branch and semester, with how far they are. */
  async overview(userId: string) {
    const user = await User.findById(userId).select("branchId semester").lean();
    if (!user) throw notFound("User not found");
    // Students who typed their own branch or semester have no standard syllabus to match.
    if (!user.branchId || !user.semester)
      return { syllabusMatched: false, overall: summarise(0, 0, 0), subjects: [] };

    const subjects = await Subject.find({ branchIds: user.branchId, semester: user.semester })
      .select("code name credits type")
      .sort({ code: 1 })
      .lean();
    const ids = subjects.map((s) => s._id);
    const [totals, mine] = await Promise.all([
      Topic.aggregate<{ _id: Types.ObjectId; n: number }>([
        { $match: { subjectId: { $in: ids } } },
        { $group: { _id: "$subjectId", n: { $sum: 1 } } },
      ]),
      TopicProgress.aggregate<{ _id: { s: Types.ObjectId; status: string }; n: number }>([
        { $match: { userId: new Types.ObjectId(userId), subjectId: { $in: ids } } },
        { $group: { _id: { s: "$subjectId", status: "$status" }, n: { $sum: 1 } } },
      ]),
    ]);

    const rows = subjects.map((subject) => {
      const id = String(subject._id);
      const total = totals.find((t) => String(t._id) === id)?.n ?? 0;
      const count = (status: string) =>
        mine.find((m) => String(m._id.s) === id && m._id.status === status)?.n ?? 0;
      return { ...subject, ...summarise(total, count("done"), count("learning")) };
    });
    const sum = (key: "total" | "done" | "learning") => rows.reduce((n, r) => n + r[key], 0);
    return {
      syllabusMatched: true,
      overall: summarise(sum("total"), sum("done"), sum("learning")),
      subjects: rows,
    };
  },
};
