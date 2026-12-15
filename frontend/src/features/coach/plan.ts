import type { Task } from "@/features/assignments/api";
import type { SubjectProgress } from "@/features/dashboard/api";
import type { Summary } from "@/features/planner/api";

export type Advice = { id: string; title: string; why: string; to: string };

const WEEK = 7 * 86_400_000;

/** The week's to-do list, made by simple rules from the student's own data. */
export function weekPlan(
  tasks: Task[],
  attendance: Summary["subjects"],
  subjects: SubjectProgress[],
  now = Date.now(),
): Advice[] {
  const due = tasks
    .filter((t) => t.status === "pending" && Date.parse(t.dueAt) - now < WEEK)
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
    .map((t) => ({
      id: `task-${t._id}`,
      title: `Finish "${t.title}"`,
      why: Date.parse(t.dueAt) < now ? "It is late." : "Due this week.",
      to: "/student/assignments",
    }));
  const low = attendance
    .filter((s) => s.below)
    .map((s) => ({
      id: `attend-${s.subject}`,
      title: `Attend every ${s.subject} class`,
      why: `Attendance is ${s.percent}%, you need ${s.required}%.`,
      to: "/student/planner",
    }));
  const study = [...subjects]
    .filter((s) => s.done < s.total)
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 3)
    .map((s) => ({
      id: `study-${s._id}`,
      title: `Study two topics of ${s.name}`,
      why: `Only ${s.percent}% is done.`,
      to: "/student/syllabus",
    }));
  return [...due, ...low, ...study];
}
