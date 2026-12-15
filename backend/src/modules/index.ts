import { Router } from "express";
import { academicsRouter } from "./academics/academics.routes";
import { adminOverviewRouter } from "./admin-users/admin-overview.routes";
import { adminUsersRouter } from "./admin-users/admin-users.routes";
import { aiRouter } from "./ai/ai.routes";
import { attendanceRouter, timetableRouter } from "./attendance/attendance.routes";
import { authRouter } from "./auth/auth.routes";
import { careerRouter } from "./career/career.routes";
import { communityRouter } from "./community/community.routes";
import { communityAdminRouter } from "./community/moderation.routes";
import { contactRouter } from "./contact/contact.routes";
import { englishRouter } from "./english/english.routes";
import { filesRouter } from "./files/files.routes";
import {
  checklistRouter,
  firstYearAdminRouter,
  firstYearRouter,
} from "./firstyear/firstyear.routes";
import { gradesRouter } from "./grades/grades.routes";
import { itemsRouter } from "./items/items.routes";
import { mindMapsRouter } from "./mindmaps/mindmaps.routes";
import { progressRouter } from "./progress/progress.routes";
import { questionsAdminRouter, questionsRouter } from "./questions/questions.routes";
import { siteAdminRouter, sitePublicRouter } from "./site/site.routes";
import { referenceRouter } from "./reference/reference.routes";
import { syllabusAdminRouter, syllabusRouter } from "./syllabus/syllabus.routes";
import { notificationsRouter, tasksRouter } from "./tasks/tasks.routes";
import { usersRouter } from "./users/users.routes";
import { vivaRouter } from "./viva/viva.routes";
import { writingRouter } from "./writing/writing.routes";

/** All routes live under /api/v1 (TDD 9). Add each new feature module here. */
export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/me/progress", progressRouter);
v1Router.use("/me/grades", gradesRouter);
v1Router.use("/me/timetable", timetableRouter);
v1Router.use("/me/attendance", attendanceRouter);
v1Router.use("/me/tasks", tasksRouter);
v1Router.use("/me/checklist", checklistRouter);
v1Router.use("/me/ai", aiRouter);
v1Router.use("/me/mindmaps", mindMapsRouter);
v1Router.use("/me/english", englishRouter);
v1Router.use("/me/writing", writingRouter);
v1Router.use("/me/viva", vivaRouter);
v1Router.use("/me/career", careerRouter);
v1Router.use("/me/items", itemsRouter);
v1Router.use("/reference", referenceRouter);
v1Router.use("/me/notifications", notificationsRouter);
v1Router.use("/me", usersRouter);
v1Router.use("/files", filesRouter);
v1Router.use("/contact", contactRouter);
v1Router.use("/community", communityRouter);
v1Router.use("/admin/overview", adminOverviewRouter);
v1Router.use("/admin/site", siteAdminRouter);
v1Router.use("/admin/community", communityAdminRouter);
v1Router.use("/admin/users", adminUsersRouter);
v1Router.use("/admin/questions", questionsAdminRouter);
v1Router.use("/admin", syllabusAdminRouter);
v1Router.use("/admin", firstYearAdminRouter);
v1Router.use(sitePublicRouter); // /site
v1Router.use(firstYearRouter); // /guides /glossary
v1Router.use(academicsRouter); // /universities /branches /subjects
v1Router.use(syllabusRouter); // /regulations /subjects/:id
v1Router.use(questionsRouter); // /subjects/:id/questions
