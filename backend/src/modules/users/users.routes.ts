import { Router } from "express";
import { User } from "#db";
import { onboardingSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { toPublicUser } from "../auth/auth.service";

export const usersRouter = Router();
usersRouter.use(auth);

usersRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw notFound("User not found");
    ok(res, toPublicUser(user));
  }),
);

usersRouter.patch(
  "/onboarding",
  validate({ body: onboardingSchema }),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const user = await User.findByIdAndUpdate(
      req.user!.id,
      {
        universityId: b.universityId,
        branchId: b.branchId,
        collegeId: b.collegeId,
        semester: b.semester,
        language: b.language,
        "onboarding.done": true,
        "onboarding.step": 99,
      },
      { new: true },
    );
    if (!user) throw notFound("User not found");
    ok(res, toPublicUser(user));
  }),
);
