import { Router } from "express";
import { z } from "zod";
import { Branch, User } from "#db";
import { asyncHandler } from "../../lib/asyncHandler";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  branchName,
  library,
  referenceBranchFor,
  REFERENCE_BRANCHES,
  REFERENCE_KINDS,
} from "./reference.service";

const params = z.object({ kind: z.enum(REFERENCE_KINDS) });
const query = z.object({
  branch: z.enum(REFERENCE_BRANCHES).optional(),
  q: z.string().trim().max(60).optional(),
  level: z.string().trim().max(20).optional(),
  free: z.enum(["1", "true"]).optional(),
});

/** Branch-wise reference library from EngiMate 3.0: standards, certifications, competitions … */
export const referenceRouter = Router();
referenceRouter.use(auth);

referenceRouter.get(
  "/branches",
  asyncHandler(async (req, res) => {
    const mine = await myBranch(req.user!.id);
    ok(res, {
      mine,
      branches: REFERENCE_BRANCHES.map((key) => ({ key, name: branchName(key) })),
    });
  }),
);

referenceRouter.get(
  "/:kind",
  validate({ params, query }),
  asyncHandler(async (req, res) => {
    const { kind } = req.params as unknown as z.infer<typeof params>;
    const q = req.query as unknown as z.infer<typeof query>;
    const branch = q.branch ?? (await myBranch(req.user!.id)) ?? "computer";
    ok(res, library(kind, branch, { q: q.q, level: q.level, free: Boolean(q.free) }), {
      branch,
      branchName: branchName(branch),
    });
  }),
);

async function myBranch(userId: string) {
  const user = await User.findById(userId, "branchId").lean();
  if (!user?.branchId) return null;
  const branch = await Branch.findById(user.branchId, "code family").lean();
  return referenceBranchFor(branch?.code, branch?.family);
}
