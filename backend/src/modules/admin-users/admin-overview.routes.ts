import { Router } from "express";
import {
  AuditLog,
  ChecklistItem,
  CommunityAnswer,
  CommunityQuestion,
  GlossaryTerm,
  Guide,
  Question,
  Regulation,
  Subject,
  University,
  User,
} from "#db";
import { asyncHandler } from "../../lib/asyncHandler";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";

/** Platform-wide summary metrics and recent audit trail: platform admin only. */
export const adminOverviewRouter = Router();
adminOverviewRouter.use(auth, requireRole("platformAdmin"));

adminOverviewRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      students,
      teachers,
      mentors,
      pendingApprovals,
      blocked,
      archived,
      universities,
      regulations,
      subjects,
      questions,
      guides,
      publishedGuides,
      glossary,
      checklist,
      communityQuestions,
      reportedQuestions,
      reportedAnswers,
      logs,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "teacher" }),
      User.countDocuments({ role: "mentor" }),
      User.countDocuments({ roleApproved: false, isVerified: true, blockedAt: null }),
      User.countDocuments({ blockedAt: { $ne: null } }),
      User.countDocuments({ deletedAt: { $ne: null } }),
      University.countDocuments({}),
      Regulation.countDocuments({}),
      Subject.countDocuments({}),
      Question.countDocuments({}),
      Guide.countDocuments({}),
      Guide.countDocuments({ published: true }),
      GlossaryTerm.countDocuments({}),
      ChecklistItem.countDocuments({}),
      CommunityQuestion.countDocuments({}),
      CommunityQuestion.countDocuments({ reportCount: { $gt: 0 } }),
      CommunityAnswer.countDocuments({ reportCount: { $gt: 0 } }),
      AuditLog.find({})
        .sort({ at: -1 })
        .limit(8)
        .select("actorId action targetType targetId at")
        .lean(),
    ]);

    const actorIds = [...new Set(logs.map((l) => l.actorId).filter(Boolean))];
    const actors = actorIds.length
      ? await User.find({ _id: { $in: actorIds } })
          .select("name")
          .lean<{ _id: unknown; name: string }[]>()
      : [];
    const actorNames = new Map(actors.map((a) => [String(a._id), a.name]));

    ok(res, {
      users: {
        total: totalUsers,
        students,
        teachers,
        mentors,
        pendingApprovals,
        blocked,
        archived,
      },
      content: {
        universities,
        regulations,
        subjects,
        questions,
        guides,
        publishedGuides,
        glossary,
        checklist,
      },
      community: {
        questions: communityQuestions,
        reportedQuestions,
        reportedAnswers,
        totalReports: reportedQuestions + reportedAnswers,
      },
      recentActivity: logs.map((entry) => ({
        _id: String(entry._id),
        action: entry.action,
        targetType: entry.targetType ?? null,
        targetId: entry.targetId ?? null,
        at: entry.at,
        actorName: entry.actorId ? (actorNames.get(String(entry.actorId)) ?? "Admin") : "System",
      })),
    });
  }),
);
