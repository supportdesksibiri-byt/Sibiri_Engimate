import { Router } from "express";
import { z } from "zod";
import { GradeRecord, University, User } from "#db";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError, notFound } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { average, calculateSgpa, type Entry, type Scale } from "./grades.calc";

const entriesBody = z.object({
  entries: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Name the subject").max(120),
        credits: z.number().min(0.5).max(20),
        grade: z.string().trim().toUpperCase().min(1).max(3),
      }),
    )
    .min(1, "Add at least one subject")
    .max(20),
});
const semesterParam = z.object({ semester: z.coerce.number().int().min(1).max(10) });

/** The grade scale of the user's university (MAKAUT if they have not chosen one). */
async function scaleFor(userId: string): Promise<Scale> {
  const user = await User.findById(userId).select("universityId").lean();
  const university = await University.findOne(
    user?.universityId ? { _id: user.universityId } : { code: "MAKAUT" },
  ).lean();
  const scale = (university?.gradingRules as { grades?: Scale } | undefined)?.grades;
  if (!scale)
    throw new AppError(409, "NO_GRADING_RULES", "Grading rules are not set for your university");
  return scale;
}

/** SGPA / CGPA calculator (F-32). A user can only ever see their own results. */
export const gradesRouter = Router();
gradesRouter.use(auth);

gradesRouter.get(
  "/scale",
  asyncHandler(async (req, res) => ok(res, await scaleFor(req.user!.id))),
);

/** Try out grades without saving anything. */
gradesRouter.post(
  "/calculate",
  validate({ body: entriesBody }),
  asyncHandler(async (req, res) => {
    const { entries } = req.body as { entries: Entry[] };
    ok(res, calculateSgpa(entries, await scaleFor(req.user!.id)));
  }),
);

/** All saved semesters and the CGPA across them. */
gradesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const semesters = await GradeRecord.find({ userId: req.user!.id })
      .select("-userId")
      .sort({ semester: 1 })
      .lean();
    const credits = semesters.reduce((n, s) => n + s.credits, 0);
    const creditPoints = semesters.reduce((n, s) => n + s.creditPoints, 0);
    ok(res, { cgpa: average(creditPoints, credits), credits, semesters });
  }),
);

/** Saving a semester again replaces it. */
gradesRouter.put(
  "/semesters/:semester",
  validate({ params: semesterParam, body: entriesBody }),
  asyncHandler(async (req, res) => {
    const { semester } = req.params as unknown as { semester: number };
    const { entries } = req.body as { entries: Entry[] };
    const result = calculateSgpa(entries, await scaleFor(req.user!.id));
    await GradeRecord.updateOne(
      { userId: req.user!.id, semester },
      { $set: result },
      { upsert: true, runValidators: true },
    );
    ok(res, { semester, ...result });
  }),
);

gradesRouter.delete(
  "/semesters/:semester",
  validate({ params: semesterParam }),
  asyncHandler(async (req, res) => {
    const { semester } = req.params as unknown as { semester: number };
    const { deletedCount } = await GradeRecord.deleteOne({ userId: req.user!.id, semester });
    if (!deletedCount) throw notFound("No result saved for that semester");
    ok(res, { deleted: true });
  }),
);
