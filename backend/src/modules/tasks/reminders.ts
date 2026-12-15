// Used by the background worker, so this must not import anything from the API's config.
import { Notification, Task } from "#db";

/** Hours before the deadline at which a student is reminded (F-43). */
export const REMINDER_HOURS = [72, 24, 2] as const;
const LABEL = { 72: "3 days", 24: "1 day", 2: "2 hours" } as const;
const HOUR = 60 * 60 * 1000;

/** The reminder that applies right now: the closest one the deadline has reached. */
export function reminderFor(dueAt: Date, now: Date) {
  const left = (dueAt.getTime() - now.getTime()) / HOUR;
  if (left <= 0) return undefined;
  return [...REMINDER_HOURS].reverse().find((hours) => left <= hours);
}

/** Creates the notifications that have become due. Safe to run as often as you like. */
export async function sendTaskReminders(now = new Date()) {
  const tasks = Task.find({
    status: "pending",
    dueAt: { $gt: now, $lte: new Date(now.getTime() + REMINDER_HOURS[0] * HOUR) },
  })
    .select("userId title dueAt")
    .lean()
    .cursor();

  let sent = 0;
  for await (const task of tasks) {
    const hours = reminderFor(task.dueAt, now);
    if (!hours) continue;
    // Claim the reminder first, so two workers can never both send it.
    const claim = await Task.updateOne(
      {
        _id: task._id,
        status: "pending",
        $or: [{ lastReminder: null }, { lastReminder: { $gt: hours } }],
      },
      { $set: { lastReminder: hours } },
    );
    if (!claim.modifiedCount) continue;
    await Notification.create({
      userId: task.userId,
      taskId: task._id,
      type: "task-reminder",
      title: `Due within ${LABEL[hours]}: ${task.title}`,
      body: `Deadline: ${task.dueAt.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      })}`,
    });
    sent++;
  }
  return sent;
}
