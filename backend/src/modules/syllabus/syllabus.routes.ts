import { Router, type Request } from "express";
import { z, type ZodType } from "zod";
import { objectIdSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { created, ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import * as s from "./syllabus.schemas";
import { syllabusService as service } from "./syllabus.service";

const idParam = z.object({ id: objectIdSchema });
const idOf = (req: Request) => req.params.id as string;

/** Reading the syllabus: any signed-in user. */
export const syllabusRouter = Router();

syllabusRouter.get(
  "/regulations",
  auth,
  validate({ query: s.regulationQuerySchema }),
  asyncHandler(async (req, res) => ok(res, await service.listRegulations(req.query))),
);
syllabusRouter.get(
  "/subjects/:id",
  auth,
  validate({ params: idParam }),
  asyncHandler(async (req, res) => ok(res, await service.getSubjectTree(idOf(req)))),
);

/** Changing the syllabus: platform admin only (F-81). Every change is written to the audit log. */
export const syllabusAdminRouter = Router();
const admin = [auth, requireRole("platformAdmin")];

syllabusAdminRouter.get(
  "/subjects",
  ...admin,
  validate({ query: s.subjectQuerySchema }),
  asyncHandler(async (req, res) => ok(res, await service.listSubjects(req.query))),
);

type Doc = { _id: unknown };

function createRoute<T>(
  path: string,
  type: string,
  schema: ZodType<T>,
  run: (body: T, parentId: string) => Promise<Doc>,
) {
  syllabusAdminRouter.post(
    path,
    ...admin,
    validate({ body: schema, ...(path.includes(":id") && { params: idParam }) }),
    asyncHandler(async (req, res) => {
      const doc = await run(req.body as T, idOf(req));
      audit(req, `syllabus.${type}.create`, { type, id: String(doc._id) });
      created(res, doc);
    }),
  );
}

function itemRoutes<T>(
  path: string,
  type: string,
  schema: ZodType<T>,
  update: (id: string, body: T) => Promise<Doc>,
  remove: (id: string) => Promise<void>,
) {
  syllabusAdminRouter.patch(
    `${path}/:id`,
    ...admin,
    validate({ params: idParam, body: schema }),
    asyncHandler(async (req, res) => {
      const doc = await update(idOf(req), req.body as T);
      audit(req, `syllabus.${type}.update`, { type, id: idOf(req) }, req.body);
      ok(res, doc);
    }),
  );
  syllabusAdminRouter.delete(
    `${path}/:id`,
    ...admin,
    validate({ params: idParam }),
    asyncHandler(async (req, res) => {
      await remove(idOf(req));
      audit(req, `syllabus.${type}.delete`, { type, id: idOf(req) });
      ok(res, { deleted: true });
    }),
  );
}

createRoute("/regulations", "regulation", s.regulationSchema, (b) => service.createRegulation(b));
createRoute("/subjects", "subject", s.subjectSchema, (b) => service.createSubject(b));
createRoute("/subjects/:id/units", "unit", s.unitSchema, (b, id) => service.createUnit(id, b));
createRoute("/units/:id/topics", "topic", s.topicSchema, (b, id) => service.createTopic(id, b));

itemRoutes(
  "/regulations",
  "regulation",
  s.regulationUpdateSchema,
  service.updateRegulation,
  service.deleteRegulation,
);
itemRoutes(
  "/subjects",
  "subject",
  s.subjectUpdateSchema,
  service.updateSubject,
  service.deleteSubject,
);
itemRoutes("/units", "unit", s.unitUpdateSchema, service.updateUnit, service.deleteUnit);
itemRoutes("/topics", "topic", s.topicUpdateSchema, service.updateTopic, service.deleteTopic);
