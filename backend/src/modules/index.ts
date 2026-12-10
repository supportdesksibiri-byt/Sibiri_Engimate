import { Router } from "express";
import { academicsRouter } from "./academics/academics.routes";
import { authRouter } from "./auth/auth.routes";
import { contactRouter } from "./contact/contact.routes";
import { filesRouter } from "./files/files.routes";
import { syllabusAdminRouter, syllabusRouter } from "./syllabus/syllabus.routes";
import { usersRouter } from "./users/users.routes";

/** All routes live under /api/v1 (TDD 9). Add each new feature module here. */
export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/me", usersRouter);
v1Router.use("/files", filesRouter);
v1Router.use("/contact", contactRouter);
v1Router.use("/admin", syllabusAdminRouter);
v1Router.use(academicsRouter); // /universities /branches /subjects
v1Router.use(syllabusRouter); // /regulations /subjects/:id
