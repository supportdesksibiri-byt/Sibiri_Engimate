import { Router } from "express";
import { z } from "zod";
import { ITEM_KINDS, StudentItem, type ItemKind } from "#db";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError, notFound } from "../../lib/errors";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";

/** How many items of each kind one student may keep, and how big each can be (bytes of JSON). */
export const LIMITS: Record<ItemKind, { max: number; bytes: number }> = {
  saved: { max: 500, bytes: 2_000 },
  path: { max: 50, bytes: 20_000 },
  project: { max: 30, bytes: 60_000 },
  resume: { max: 5, bytes: 30_000 },
  placement: { max: 200, bytes: 4_000 },
  vault: { max: 300, bytes: 8_000 },
  studio: { max: 30, bytes: 60_000 },
  feed: { max: 100, bytes: 4_000 },
  github: { max: 30, bytes: 10_000 },
};

/** Plain JSON only: no `$` or `.` keys (Mongo operators) and not too deep. */
export function isPlain(value: unknown, depth = 0): boolean {
  if (depth > 8) return false;
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return true;
  if (Array.isArray(value))
    return value.length <= 2000 && value.every((v) => isPlain(v, depth + 1));
  if (typeof value === "object") {
    return Object.entries(value as object).every(
      ([k, v]) => !/^[$]|[.]|^__proto__$/.test(k) && isPlain(v, depth + 1),
    );
  }
  return false;
}

const params = z.object({ kind: z.enum(ITEM_KINDS) });
const idParams = params.extend({ id: objectIdSchema });
const body = z.object({
  key: z.string().trim().min(1).max(200).optional(),
  data: z
    .record(z.string(), z.unknown())
    .refine((d) => Object.keys(d).length > 0, "Nothing to save"),
});

const writeLimit = createLimiter({
  name: "items-write",
  windowMs: 60_000,
  limit: 120,
  key: (req) => req.user!.id,
});

const view = (d: { _id: unknown; key?: string | null; data: unknown; updatedAt?: Date }) => ({
  id: String(d._id),
  key: d.key ?? null,
  data: d.data,
  updatedAt: d.updatedAt,
});

function checkData(kind: ItemKind, data: unknown) {
  if (!isPlain(data)) throw new AppError(400, "BAD_REQUEST", "That data cannot be saved");
  if (JSON.stringify(data).length > LIMITS[kind].bytes)
    throw new AppError(413, "TOO_LARGE", "That is too big to save");
}

/** A student's saved items for each EngiMate 3.0 tool. Always scoped to the signed-in user. */
export const itemsRouter = Router();
itemsRouter.use(auth);

itemsRouter.get(
  "/:kind",
  validate({ params }),
  asyncHandler(async (req, res) => {
    const { kind } = req.params as unknown as z.infer<typeof params>;
    const rows = await StudentItem.find({ userId: req.user!.id, kind })
      .sort({ updatedAt: -1 })
      .limit(LIMITS[kind].max)
      .lean();
    ok(res, rows.map(view));
  }),
);

/** With a `key` this saves or replaces the one item with that key; without it, it adds a new one. */
itemsRouter.post(
  "/:kind",
  validate({ params, body }),
  writeLimit,
  asyncHandler(async (req, res) => {
    const { kind } = req.params as unknown as z.infer<typeof params>;
    const { key, data } = req.body as z.infer<typeof body>;
    checkData(kind, data);
    const userId = req.user!.id;
    const existing = key ? await StudentItem.findOne({ userId, kind, key }) : null;
    if (existing) {
      existing.data = data;
      await existing.save();
      return ok(res, view(existing.toObject()));
    }
    if ((await StudentItem.countDocuments({ userId, kind })) >= LIMITS[kind].max)
      throw new AppError(
        409,
        "LIMIT_REACHED",
        "You have saved the most you can here. Delete one first.",
      );
    try {
      const doc = await StudentItem.create({ userId, kind, key, data });
      return created(res, view(doc.toObject()));
    } catch (error) {
      // two saves with the same key at the same moment: the second just replaces the first
      if ((error as { code?: number }).code !== 11000) throw error;
      const doc = await StudentItem.findOneAndUpdate(
        { userId, kind, key },
        { data },
        { new: true },
      );
      return ok(res, view(doc!.toObject()));
    }
  }),
);

itemsRouter.put(
  "/:kind/:id",
  validate({ params: idParams, body: body.pick({ data: true }) }),
  writeLimit,
  asyncHandler(async (req, res) => {
    const { kind, id } = req.params as unknown as z.infer<typeof idParams>;
    checkData(kind, req.body.data);
    const doc = await StudentItem.findOneAndUpdate(
      { _id: id, userId: req.user!.id, kind },
      { data: req.body.data },
      { new: true },
    );
    if (!doc) throw notFound("Not found");
    ok(res, view(doc.toObject()));
  }),
);

itemsRouter.delete(
  "/:kind/:id",
  validate({ params: idParams }),
  writeLimit,
  asyncHandler(async (req, res) => {
    const { kind, id } = req.params as unknown as z.infer<typeof idParams>;
    const gone = await StudentItem.deleteOne({ _id: id, userId: req.user!.id, kind });
    if (!gone.deletedCount) throw notFound("Not found");
    ok(res, { id });
  }),
);
