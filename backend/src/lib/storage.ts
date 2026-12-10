import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env";

// Works with MinIO, any S3-compatible provider or AWS S3 - only env vars change (TDD 4.3).
export const s3 = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  forcePathStyle: true,
  credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
});

export const uploadUrl = (bucket: string, key: string, contentType: string) =>
  getSignedUrl(s3, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }), {
    expiresIn: 300,
  });

export const downloadUrl = (bucket: string, key: string) =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 600 });

export const objectExists = async (bucket: string, key: string) => {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch {
    return false;
  }
};

/** {collegeId}/{type}/{yyyy}/{mm}/{fileId}.{ext} (TDD 4.3) */
export const buildKey = (
  collegeId: string | undefined,
  type: string,
  fileId: string,
  ext: string,
  d = new Date(),
) =>
  `${collegeId ?? "global"}/${type}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${fileId}.${ext}`;
