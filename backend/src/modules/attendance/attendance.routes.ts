import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { AttendanceRecord, Timetable, University, User } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { standing, todayInIndia } from "./attendance.calc";
import * as s from "./attendance.schemas";

type Class = z.infer<typeof s.timetableSchema>["classes"][number];

const inOrder = (classes: Class[]) =>
  [...classes].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));

async function classesOf(userId: string): Promise<Class[]> {
  const timetable = await Timetable.findOne({ userId }).lean();
  return inOrder((timetable?.classes ?? []) as unknown as Class[]);
}

/** The attendance percentage the user's university asks for (75 if not set). */
async function requiredFor(userId: string) {
  const user = await User.findById(userId).select("universityId").lean();
  const university = user?.universityId
    ? await University.findById(user.universityId).select("attendanceRule").lean()
    : null;
  return university?.attendanceRule ?? 75;
}

/** Weekly class timetable (F-41). */
export const timetableRouter = Router();
timetableRouter.use(auth);

timetableRouter.get(
  "/",
  asyncHandler(async (req, res) => ok(res, { classes: await classesOf(req.user!.id) })),
);

/** Replaces the whole week. */
timetableRouter.put(
  "/",
  validate({ body: s.timetableSchema }),
  asyncHandler(async (req, res) => {
    const { classes } = req.body as z.infer<typeof s.timetableSchema>;
    await Timetable.updateOne({ userId: req.user!.id }, { $set: { classes } }, { upsert: true });
    ok(res, { classes: inOrder(classes) });
  }),
);

/** Today's classes, each with what has been marked so far. */
timetableRouter.get(
  "/today",
  asyncHandler(async (req, res) => {
    const { date, day } = todayInIndia();
    const [classes, marked] = await Promise.all([
      classesOf(req.user!.id),
      AttendanceRecord.find({ userId: req.user!.id, date }).lean(),
    ]);
    ok(res, {
      date,
      classes: classes
        .filter((c) => c.day === day)
        .map((c) => ({
          ...c,
          status:
            marked.find((m) => m.subject === c.subject && m.start === c.start)?.status ?? null,
        })),
    });
  }),
);

/** Attendance tracker (F-42). A user can only ever see and change their own records. */
export const attendanceRouter = Router();
attendanceRouter.use(auth);

/** Marking the same class again corrects it. */
attendanceRouter.put(
  "/",
  validate({ body: s.markSchema }),
  asyncHandler(async (req, res) => {
    const { subject, date, start = "", status } = req.body as z.infer<typeof s.markSchema>;
    const record = await AttendanceRecord.findOneAndUpdate(
      { userId: req.user!.id, date, subject, start },
      { $set: { status } },
      { upsert: true, new: true },
    ).lean();
    ok(res, record);
  }),
);

attendanceRouter.get(
  "/",
  validate({ query: s.recordsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { subject, from, to } = req.query as z.infer<typeof s.recordsQuerySchema>;
    const records = await AttendanceRecord.find({
      userId: req.user!.id,
      ...(subject && { subject }),
      ...((from || to) && { date: { ...(from && { $gte: from }), ...(to && { $lte: to }) } }),
    })
      .select("-userId")
      .sort({ date: -1, start: -1 })
      .limit(500)
      .lean();
    ok(res, records);
  }),
);

/** Percentage per subject and overall, with how many classes can safely be missed. */
attendanceRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const [required, rows] = await Promise.all([
      requiredFor(req.user!.id),
      AttendanceRecord.aggregate<{ _id: string; present: number; absent: number }>([
        { $match: { userId: new Types.ObjectId(req.user!.id) } },
        {
          $group: {
            _id: "$subject",
            present: { $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);
    const total = (key: "present" | "absent") => rows.reduce((n, r) => n + r[key], 0);
    ok(res, {
      overall: standing(total("present"), total("absent"), required),
      subjects: rows.map((r) => ({ subject: r._id, ...standing(r.present, r.absent, required) })),
    });
  }),
);

attendanceRouter.delete(
  "/:id",
  validate({ params: z.object({ id: objectIdSchema }) }),
  asyncHandler(async (req, res) => {
    const { deletedCount } = await AttendanceRecord.deleteOne({
      _id: req.params.id,
      userId: req.user!.id,
    });
    if (!deletedCount) throw notFound("Record not found");
    ok(res, { deleted: true });
  }),
);
