import { Router } from "express";
import { z } from "zod";
import { Notification, Task } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

const idParam = z.object({ id: objectIdSchema });
const fields = z.object({
  title: z.string().trim().min(1, "Give the assignment a title").max(160),
  subject: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(2000).optional(),
  /** with timezone, e.g. 2027-01-15T17:00:00+05:30 */
  dueAt: z.iso.datetime({ offset: true, message: "Choose a deadline" }),
});
const updateSchema = fields
  .extend({ status: z.enum(["pending", "done"]) })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
const listQuery = z.object({ status: z.enum(["pending", "done", "overdue"]).optional() });

const withOverdue = <T extends { status?: string | null; dueAt: Date }>(task: T) => ({
  ...task,
  overdue: task.status === "pending" && task.dueAt.getTime() < Date.now(),
});

/** Assignment tracker (F-43). A user can only ever see and change their own tasks. */
export const tasksRouter = Router();
tasksRouter.use(auth);

/** Soonest deadline first; finished ones show the latest first. */
tasksRouter.get(
  "/",
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { status } = req.query as z.infer<typeof listQuery>;
    const filter =
      status === "overdue"
        ? { status: "pending" as const, dueAt: { $lt: new Date() } }
        : status
          ? { status }
          : {};
    const tasks = await Task.find({ userId: req.user!.id, ...filter })
      .select("-userId -lastReminder")
      .sort({ dueAt: status === "done" ? -1 : 1 })
      .limit(500)
      .lean();
    ok(res, tasks.map(withOverdue));
  }),
);

tasksRouter.post(
  "/",
  validate({ body: fields }),
  asyncHandler(async (req, res) => {
    const task = await Task.create({
      ...(req.body as z.infer<typeof fields>),
      userId: req.user!.id,
    });
    created(res, withOverdue(task.toObject()));
  }),
);

tasksRouter.patch(
  "/:id",
  validate({ params: idParam, body: updateSchema }),
  asyncHandler(async (req, res) => {
    const input = req.body as z.infer<typeof updateSchema>;
    const task = await Task.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!task) throw notFound("Assignment not found");
    // a new deadline needs new reminders
    if (input.dueAt && new Date(input.dueAt).getTime() !== task.dueAt.getTime())
      task.set("lastReminder", undefined);
    if (input.status && input.status !== task.status)
      task.set("completedAt", input.status === "done" ? new Date() : undefined);
    task.set(input);
    await task.save();
    ok(res, withOverdue(task.toObject()));
  }),
);

tasksRouter.delete(
  "/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const { deletedCount } = await Task.deleteOne({ _id: req.params.id, userId: req.user!.id });
    if (!deletedCount) throw notFound("Assignment not found");
    await Notification.deleteMany({ taskId: req.params.id, userId: req.user!.id });
    ok(res, { deleted: true });
  }),
);

/** In-app notifications. For now these are assignment reminders. */
export const notificationsRouter = Router();
notificationsRouter.use(auth);

notificationsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const [items, unread] = await Promise.all([
      Notification.find({ userId }).select("-userId").sort({ createdAt: -1 }).limit(50).lean(),
      Notification.countDocuments({ userId, readAt: null }),
    ]);
    ok(res, items, { unread });
  }),
);

notificationsRouter.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ userId: req.user!.id, readAt: null }, { readAt: new Date() });
    ok(res, { read: true });
  }),
);

notificationsRouter.post(
  "/:id/read",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const { matchedCount } = await Notification.updateOne(
      { _id: req.params.id, userId: req.user!.id },
      { readAt: new Date() },
    );
    if (!matchedCount) throw notFound("Notification not found");
    ok(res, { read: true });
  }),
);
