import { Router } from "express";
import type { Model } from "mongoose";
import { z } from "zod";
import { ChecklistItem, ChecklistTick, GlossaryTerm, Guide } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

const idParam = z.object({ id: objectIdSchema });
const text = (max: number) => z.string().trim().min(1).max(max);
const order = z.number().int().min(0).max(1000).optional();

const guideSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and dashes")
    .max(80),
  title: text(120),
  summary: z.string().trim().max(300).optional(),
  body: text(20000),
  order,
  published: z.boolean().optional(),
});
const termSchema = z.object({ term: text(80), meaning: text(600) });
const itemSchema = z.object({
  title: text(160),
  details: z.string().trim().max(600).optional(),
  order,
});

/** Reading: any signed-in user. */
export const firstYearRouter = Router();

firstYearRouter.get(
  "/guides",
  auth,
  asyncHandler(async (_req, res) =>
    ok(
      res,
      await Guide.find({ published: true })
        .select("slug title summary")
        .sort({ order: 1, title: 1 })
        .lean(),
    ),
  ),
);

firstYearRouter.get(
  "/guides/:slug",
  auth,
  asyncHandler(async (req, res) => {
    const guide = await Guide.findOne({ slug: String(req.params.slug), published: true }).lean();
    if (!guide) throw notFound("Guide not found");
    ok(res, guide);
  }),
);

const glossaryQuery = z.object({ q: z.string().trim().max(60).optional() });

firstYearRouter.get(
  "/glossary",
  auth,
  validate({ query: glossaryQuery }),
  asyncHandler(async (req, res) => {
    const { q } = req.query as z.infer<typeof glossaryQuery>;
    const pattern = q?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    ok(
      res,
      await GlossaryTerm.find(pattern ? { term: { $regex: pattern, $options: "i" } } : {})
        .select("term meaning")
        .collation({ locale: "en" })
        .sort({ term: 1 })
        .lean(),
    );
  }),
);

/** The checklist with the signed-in student's ticks. */
export const checklistRouter = Router();
checklistRouter.use(auth);

checklistRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const [items, ticks] = await Promise.all([
      ChecklistItem.find().select("title details order").sort({ order: 1, title: 1 }).lean(),
      ChecklistTick.find({ userId: req.user!.id }).select("itemId").lean(),
    ]);
    const ticked = new Set(ticks.map((t) => String(t.itemId)));
    const list = items.map((item) => ({ ...item, done: ticked.has(String(item._id)) }));
    ok(res, list, { total: list.length, done: list.filter((i) => i.done).length });
  }),
);

checklistRouter.put(
  "/:id",
  validate({ params: idParam, body: z.object({ done: z.boolean() }) }),
  asyncHandler(async (req, res) => {
    const itemId = req.params.id as string;
    const { done } = req.body as { done: boolean };
    if (!(await ChecklistItem.exists({ _id: itemId }))) throw notFound("Item not found");
    const tick = { userId: req.user!.id, itemId };
    if (done) await ChecklistTick.updateOne(tick, { $setOnInsert: tick }, { upsert: true });
    else await ChecklistTick.deleteOne(tick);
    ok(res, { itemId, done });
  }),
);

/** Writing: platform admin only. */
export const firstYearAdminRouter = Router();
const admin = [auth, requireRole("platformAdmin")];

function adminRoutes<S extends z.ZodObject>(
  path: string,
  model: Model<never>,
  schema: S,
  afterDelete?: (id: string) => Promise<unknown>,
) {
  const Doc = model as unknown as Model<Record<string, unknown>>;
  const update = schema.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");

  firstYearAdminRouter.get(
    path,
    ...admin,
    asyncHandler(async (_req, res) => ok(res, await Doc.find().sort({ createdAt: 1 }).lean())),
  );
  firstYearAdminRouter.post(
    path,
    ...admin,
    validate({ body: schema }),
    asyncHandler(async (req, res) => {
      const doc = await Doc.create(req.body as Record<string, unknown>);
      audit(req, `content${path.replace("/", ".")}.create`, { type: path, id: String(doc._id) });
      created(res, doc);
    }),
  );
  firstYearAdminRouter.patch(
    `${path}/:id`,
    ...admin,
    validate({ params: idParam, body: update }),
    asyncHandler(async (req, res) => {
      const id = req.params.id as string;
      const doc = await Doc.findByIdAndUpdate(id, req.body as Record<string, unknown>, {
        new: true,
        runValidators: true,
      });
      if (!doc) throw notFound();
      audit(req, `content${path.replace("/", ".")}.update`, { type: path, id });
      ok(res, doc);
    }),
  );
  firstYearAdminRouter.delete(
    `${path}/:id`,
    ...admin,
    validate({ params: idParam }),
    asyncHandler(async (req, res) => {
      const id = req.params.id as string;
      if (!(await Doc.findByIdAndDelete(id))) throw notFound();
      await afterDelete?.(id);
      audit(req, `content${path.replace("/", ".")}.delete`, { type: path, id });
      ok(res, { deleted: true });
    }),
  );
}

adminRoutes("/guides", Guide as unknown as Model<never>, guideSchema);
adminRoutes("/glossary", GlossaryTerm as unknown as Model<never>, termSchema);
adminRoutes("/checklist", ChecklistItem as unknown as Model<never>, itemSchema, (itemId) =>
  ChecklistTick.deleteMany({ itemId }),
);
