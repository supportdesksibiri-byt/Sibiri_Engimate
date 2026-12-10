import { Router } from "express";
import { z } from "zod";
import { Branch, Subject, University } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const academicsRouter = Router();

// Shared academic data has no collegeId and is readable by everyone (TDD 11.2); public so onboarding can use it.
const cacheable =
  (seconds: number) =>
  (_req: unknown, res: { setHeader(k: string, v: string): void }, next: () => void) => {
    res.setHeader("cache-control", `public, max-age=${seconds}`);
    next();
  };

academicsRouter.get(
  "/universities",
  cacheable(300),
  asyncHandler(async (_req, res) =>
    ok(res, await University.find().select("name code state").sort({ name: 1 }).lean()),
  ),
);

academicsRouter.get(
  "/branches",
  cacheable(300),
  asyncHandler(async (_req, res) =>
    ok(res, await Branch.find().select("code name family").sort({ family: 1, name: 1 }).lean()),
  ),
);

academicsRouter.get(
  "/subjects",
  auth,
  validate({
    query: z.object({ branchId: objectIdSchema, semester: z.coerce.number().int().min(1).max(10) }),
  }),
  asyncHandler(async (req, res) => {
    const { branchId, semester } = req.query as unknown as { branchId: string; semester: number };
    ok(
      res,
      await Subject.find({ branchIds: branchId, semester })
        .select("code name credits type semester")
        .lean(),
    );
  }),
);
