import { Router } from "express";
import { Branch, University, User } from "#db";
import { changePasswordSchema, onboardingSchema, profileSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { badRequest, notFound } from "../../lib/errors";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { setRefreshCookie } from "../auth/auth.cookies";
import { authService, toPublicUser } from "../auth/auth.service";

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
  "/profile",
  validate({ body: profileSchema }),
  asyncHandler(async (req, res) => {
    const { name, language, phone, about, skills, links } = req.body;
    const update: Record<string, unknown> = { name, language };
    if (phone !== undefined) update["profile.phone"] = phone;
    if (about !== undefined) update["profile.about"] = about;
    if (skills !== undefined) update["profile.skills"] = skills;
    if (links !== undefined) {
      if (links.github !== undefined) update["profile.links.github"] = links.github;
      if (links.linkedin !== undefined) update["profile.links.linkedin"] = links.linkedin;
      if (links.portfolio !== undefined) update["profile.links.portfolio"] = links.portfolio;
    }
    const user = await User.findByIdAndUpdate(req.user!.id, { $set: update }, { new: true });
    if (!user) throw notFound("User not found");
    ok(res, toPublicUser(user));
  }),
);

// slows down anyone guessing the current password on an unlocked computer
const passwordLimiter = createLimiter({
  name: "change-password",
  windowMs: 15 * 60_000,
  limit: 5,
  key: (req) => req.user!.id,
});

usersRouter.post(
  "/password",
  passwordLimiter,
  validate({ body: changePasswordSchema }),
  asyncHandler(async (req, res) => {
    const { refreshToken, ...session } = await authService.changePassword(req.user!.id, req.body, {
      ip: req.ip,
      device: req.header("user-agent"),
    });
    setRefreshCookie(res, refreshToken);
    res.setHeader("Cache-Control", "no-store");
    audit(req, "auth.password_change", { type: "user", id: req.user!.id });
    ok(res, session);
  }),
);

usersRouter.patch(
  "/onboarding",
  validate({ body: onboardingSchema }),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const [university, branch] = await Promise.all([
      University.exists({ _id: b.universityId }),
      Branch.exists({ _id: b.branchId }),
    ]);
    if (!university || !branch) throw badRequest("Choose an available university and branch.");
    const update: Record<string, unknown> = {
      universityId: b.universityId,
      branchId: b.branchId,
      collegeId: b.collegeId,
      semester: b.semester,
      year: Math.min(4, Math.ceil(b.semester / 2)),
      language: b.language,
      "onboarding.done": true,
      "onboarding.step": 99,
    };
    if (b.name !== undefined) update.name = b.name;
    if (b.branchOther !== undefined) update.branchOther = b.branchOther;
    if (b.semesterOther !== undefined) update.semesterOther = b.semesterOther;
    if (b.phone !== undefined) update["profile.phone"] = b.phone;
    if (b.about !== undefined) update["profile.about"] = b.about;
    if (b.skills !== undefined) update["profile.skills"] = b.skills;
    if (b.links !== undefined) {
      if (b.links.github !== undefined) update["profile.links.github"] = b.links.github;
      if (b.links.linkedin !== undefined) update["profile.links.linkedin"] = b.links.linkedin;
      if (b.links.portfolio !== undefined) update["profile.links.portfolio"] = b.links.portfolio;
    }
    const user = await User.findByIdAndUpdate(req.user!.id, { $set: update }, { new: true });
    if (!user) throw notFound("User not found");
    ok(res, toPublicUser(user));
  }),
);
