import bcrypt from "bcrypt";
import { Router, type Request } from "express";
import { z } from "zod";
import { Session, User } from "#db";
import { accountSchema, AUTH_LIMITS, objectIdSchema, ROLES } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

const idParam = z.object({ id: objectIdSchema });
const statusFilterSchema = z.enum(["pending", "active", "blocked", "suspended", "archived"]);
const filterQuery = z.object({
  /** part of a name or email */
  q: z.string().trim().max(80).optional(),
  role: z.enum(ROLES).optional(),
  status: statusFilterSchema.optional(),
});
const listQuery = filterQuery.extend({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
const reasonBody = z.object({ reason: z.string().trim().min(3, "Give a reason").max(300) });

const teacherBody = accountSchema.extend({
  department: z.string().trim().max(80).optional(),
  institution: z.string().trim().max(120).optional(),
});

// Only what the admin needs to see. Never password or sign-in identifiers.
const FIELDS =
  "name email role roleApproved isVerified blockedAt blockedReason deletedAt teacherProfile semester semesterOther branchId branchOther universityId createdAt lastLoginAt";

const STATUS = {
  pending: { roleApproved: false, isVerified: true, blockedAt: null },
  active: { roleApproved: { $ne: false }, isVerified: true, blockedAt: null },
  blocked: { blockedAt: { $ne: null } },
  suspended: { blockedAt: { $ne: null } },
  archived: { deletedAt: { $ne: null } },
} as const;

function buildFilter(query: z.infer<typeof filterQuery>) {
  const { q, role, status } = query;
  const pattern = q?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return {
    ...(role && { role }),
    ...(status && STATUS[status]),
    ...(pattern && {
      $or: [
        { name: { $regex: pattern, $options: "i" } },
        { email: { $regex: pattern, $options: "i" } },
      ],
    }),
  };
}

function csvCell(raw: unknown): string {
  const str = raw == null ? "" : String(raw);
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function userStatusLabel(u: {
  deletedAt?: Date | null;
  blockedAt?: Date | null;
  isVerified?: boolean;
  roleApproved?: boolean;
}) {
  if (u.deletedAt) return "Archived";
  if (u.blockedAt) return "Suspended";
  if (!u.isVerified) return "Email not verified";
  if (u.roleApproved === false) return "Waiting for approval";
  return "Active";
}

async function findTarget(req: Request) {
  const user = await User.findById(req.params.id as string);
  if (!user) throw notFound("User not found");
  if (user.role === "platformAdmin") throw forbidden("Admin accounts cannot be changed here");
  return user;
}

async function suspendAccount(userId: unknown, reason: string) {
  await User.updateOne({ _id: userId }, { blockedAt: new Date(), blockedReason: reason });
  // signs them out everywhere: no session can be renewed
  await Session.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
}

/** User management and teacher / mentor approval (F-04, F-81): platform admin only. */
export const adminUsersRouter = Router();
adminUsersRouter.use(auth, requireRole("platformAdmin"));

adminUsersRouter.get(
  "/",
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as z.infer<typeof listQuery>;
    const { page, limit } = query;
    const filter = buildFilter(query);
    const [users, total, pending, suspended, archived] = await Promise.all([
      User.find(filter)
        .select(FIELDS)
        .populate("branchId", "name code")
        .populate("universityId", "name code")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.countDocuments(STATUS.pending),
      User.countDocuments(STATUS.suspended),
      User.countDocuments(STATUS.archived),
    ]);
    ok(res, users, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      pending,
      suspended,
      archived,
    });
  }),
);

adminUsersRouter.get(
  "/export",
  validate({ query: filterQuery }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as z.infer<typeof filterQuery>;
    const filter = buildFilter(query);
    const users = await User.find(filter)
      .select(FIELDS)
      .populate("branchId", "name code")
      .populate("universityId", "name code")
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean();

    const header = [
      "Name",
      "Email",
      "Role",
      "Branch / Department",
      "Semester / Institution",
      "Status",
      "Suspension Reason",
      "Email Verified",
      "Joined",
      "Last Login",
      "Archived At",
    ];
    const rows = users.map((u) => {
      const branch = (u.branchId as { name?: string } | null)?.name ?? u.branchOther ?? "";
      const dept = u.teacherProfile?.department ?? "";
      const sem = u.semester ? `Semester ${u.semester}` : (u.semesterOther ?? "");
      const inst = u.teacherProfile?.institution ?? "";
      return [
        csvCell(u.name),
        csvCell(u.email),
        csvCell(u.role),
        csvCell(dept || branch),
        csvCell(inst || sem),
        csvCell(userStatusLabel(u)),
        csvCell(u.blockedReason ?? ""),
        csvCell(u.isVerified ? "Yes" : "No"),
        csvCell(u.createdAt ? new Date(u.createdAt).toISOString() : ""),
        csvCell(u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : ""),
        csvCell(
          (u as { deletedAt?: Date | null }).deletedAt
            ? new Date((u as { deletedAt?: Date }).deletedAt!).toISOString()
            : "",
        ),
      ].join(",");
    });

    audit(req, "user.export", { type: "user", id: "bulk" }, { count: users.length });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="engimate-users.csv"');
    res.send([header.map(csvCell).join(","), ...rows].join("\r\n"));
  }),
);

/**
 * Public sign-up is for students only, so the admin makes teacher accounts.
 * They need no email code or approval: the admin is vouching for them.
 */
adminUsersRouter.post(
  "/teachers",
  validate({ body: teacherBody }),
  asyncHandler(async (req, res) => {
    const { name, email, password, department, institution } = req.body as z.infer<
      typeof teacherBody
    >;
    // `exists` also finds deleted accounts, which still hold their email.
    if (await User.exists({ email })) throw conflict("An account with this email already exists");
    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, AUTH_LIMITS.bcryptCost),
      role: "teacher",
      roleApproved: true,
      isVerified: true,
      teacherProfile: { department, institution },
    });
    audit(req, "user.create_teacher", { type: "user", id: String(user._id) });
    created(res, { _id: user._id, name, email });
  }),
);

adminUsersRouter.post(
  "/:id/approve",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const user = await findTarget(req);
    if (user.roleApproved) throw badRequest("This account does not need approval");
    if (!user.isVerified) throw badRequest("They have not verified their email yet");
    if (user.get("blockedAt")) throw badRequest("Unsuspend this account first");
    await User.updateOne({ _id: user._id }, { roleApproved: true });
    audit(req, "user.approve", { type: "user", id: String(user._id) });
    ok(res, { approved: true });
  }),
);

/** Turns down a waiting teacher or mentor. Can be undone with unsuspend/unblock. */
adminUsersRouter.post(
  "/:id/reject",
  validate({ params: idParam, body: reasonBody }),
  asyncHandler(async (req, res) => {
    const user = await findTarget(req);
    if (user.roleApproved) throw badRequest("This account is not waiting for approval");
    const { reason } = req.body as z.infer<typeof reasonBody>;
    await suspendAccount(user._id, reason);
    audit(req, "user.reject", { type: "user", id: String(user._id) }, { reason });
    ok(res, { rejected: true });
  }),
);

const handleSuspend = asyncHandler(async (req, res) => {
  const user = await findTarget(req);
  const { reason } = req.body as z.infer<typeof reasonBody>;
  await suspendAccount(user._id, reason);
  audit(req, "user.suspend", { type: "user", id: String(user._id) }, { reason });
  ok(res, { suspended: true, blocked: true });
});

const handleUnsuspend = asyncHandler(async (req, res) => {
  const user = await findTarget(req);
  await User.updateOne({ _id: user._id }, { $unset: { blockedAt: 1, blockedReason: 1 } });
  audit(req, "user.unsuspend", { type: "user", id: String(user._id) });
  ok(res, { suspended: false, blocked: false });
});

adminUsersRouter.post(
  "/:id/suspend",
  validate({ params: idParam, body: reasonBody }),
  handleSuspend,
);
adminUsersRouter.post("/:id/block", validate({ params: idParam, body: reasonBody }), handleSuspend);
adminUsersRouter.post("/:id/unsuspend", validate({ params: idParam }), handleUnsuspend);
adminUsersRouter.post("/:id/unblock", validate({ params: idParam }), handleUnsuspend);

adminUsersRouter.post(
  "/:id/archive",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const user = await findTarget(req);
    await User.updateOne({ _id: user._id }, { $set: { deletedAt: new Date() } });
    await Session.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() });
    audit(req, "user.archive", { type: "user", id: String(user._id) });
    ok(res, { archived: true });
  }),
);

adminUsersRouter.post(
  "/:id/restore",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({
      _id: req.params.id as string,
      deletedAt: { $ne: null },
    }).setOptions({ withDeleted: true });
    if (!user) throw notFound("Archived user not found");
    if (user.role === "platformAdmin") throw forbidden("Admin accounts cannot be changed here");
    await User.updateOne({ _id: user._id }, { $set: { deletedAt: null } });
    audit(req, "user.restore", { type: "user", id: String(user._id) });
    ok(res, { archived: false });
  }),
);
