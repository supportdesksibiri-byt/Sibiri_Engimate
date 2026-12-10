import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { Router } from "express";
import { z } from "zod";
import { FileModel } from "#db";
import { objectIdSchema, uploadUrlSchema } from "#shared";
import { env } from "../../config/env";
import { asyncHandler } from "../../lib/asyncHandler";
import { forbidden, notFound, badRequest } from "../../lib/errors";
import { ok, created } from "../../lib/response";
import { buildKey, downloadUrl, objectExists, uploadUrl } from "../../lib/storage";
import { enqueueFileScan } from "../../queues";
import { auth } from "../../middleware/auth";
import { uploadLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";

export const filesRouter = Router();
filesRouter.use(auth);

const idParam = z.object({ id: objectIdSchema });

// Files never pass through the API: the browser PUTs straight to object storage (TDD 2, 10.2).
filesRouter.post(
  "/upload-url",
  uploadLimiter,
  validate({ body: uploadUrlSchema }),
  asyncHandler(async (req, res) => {
    const { purpose, mime, size, filename } = req.body;
    const fileId = randomUUID();
    const ext =
      extname(filename ?? "")
        .replace(".", "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || mime.split("/")[1]!;
    const key = buildKey(req.user!.collegeId, purpose, fileId, ext);
    const file = await FileModel.create({
      ownerId: req.user!.id,
      collegeId: req.user!.collegeId,
      bucket: env.S3_BUCKET_PRIVATE,
      key,
      mime,
      size,
      purpose,
      filename,
    });
    created(res, {
      fileId: file.id,
      uploadUrl: await uploadUrl(env.S3_BUCKET_PRIVATE, key, mime),
      expiresIn: 300,
    });
  }),
);

filesRouter.post(
  "/:id/complete",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const file = await FileModel.findOne({ _id: req.params.id, ownerId: req.user!.id });
    if (!file) throw notFound("File not found");
    if (!(await objectExists(file.bucket, file.key)))
      throw badRequest("Upload not found in storage");
    file.uploaded = true;
    await file.save();
    await enqueueFileScan({ fileId: file.id });
    ok(res, { fileId: file.id, scanStatus: file.scanStatus });
  }),
);

filesRouter.get(
  "/:id/download-url",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const file = await FileModel.findById(req.params.id);
    if (!file) throw notFound("File not found");
    const sameOwner = String(file.ownerId) === req.user!.id;
    const sameCollege = file.collegeId && String(file.collegeId) === req.user!.collegeId;
    if (!sameOwner && !sameCollege && req.user!.role !== "platformAdmin") throw forbidden();
    if (file.scanStatus !== "clean") throw badRequest("File is still being scanned or was blocked");
    ok(res, { url: await downloadUrl(file.bucket, file.key), expiresIn: 600 });
  }),
);
