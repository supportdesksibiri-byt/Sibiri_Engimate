import net from "node:net";
import { GetObjectCommand, DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { Job } from "bullmq";
import { FileModel } from "#db";
import type { FileJob } from "#shared";
import { env, isProd } from "../env";
import { logger } from "../logger";

const s3 = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  forcePathStyle: true,
  credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
});

/** clamd INSTREAM protocol: chunks prefixed with 4-byte big-endian length, terminated by a zero chunk. */
function scanStream(stream: NodeJS.ReadableStream): Promise<"clean" | "infected"> {
  return new Promise((resolve, reject) => {
    const sock = net.connect(env.CLAMAV_PORT, env.CLAMAV_HOST);
    let reply = "";
    sock.setTimeout(60_000, () => sock.destroy(new Error("clamd timeout")));
    sock.on("error", reject);
    sock.on("data", (d) => (reply += d.toString()));
    sock.on("close", () =>
      resolve(/FOUND/.test(reply) ? "infected" : /OK/.test(reply) ? "clean" : "infected"),
    );
    sock.write("zINSTREAM\0");
    stream.on("data", (chunk: Buffer) => {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(chunk.length);
      sock.write(len);
      sock.write(chunk);
    });
    stream.on("end", () => sock.end(Buffer.alloc(4)));
    stream.on("error", reject);
  });
}

export async function processFile(job: Job<FileJob>) {
  const file = await FileModel.findById(job.data.fileId);
  if (!file) return;

  if (!env.CLAMAV_HOST) {
    // Never auto-approve uploads in production without a scanner: fail so the job retries / alerts.
    if (isProd) throw new Error("CLAMAV_HOST not configured - refusing to mark file clean");
    logger.warn({ fileId: file.id }, "no ClamAV configured (dev) - marking clean");
    file.scanStatus = "clean";
    return void (await file.save());
  }

  const obj = await s3.send(new GetObjectCommand({ Bucket: file.bucket, Key: file.key }));
  const result = await scanStream(obj.Body as NodeJS.ReadableStream);
  if (result === "infected") {
    await s3.send(new DeleteObjectCommand({ Bucket: file.bucket, Key: file.key }));
    file.scanStatus = "blocked";
    logger.warn({ fileId: file.id }, "infected upload deleted");
  } else {
    file.scanStatus = "clean";
  }
  await file.save();
  // TODO(F-63/F-37): image resize to WebP, PDF text extraction, thumbnails.
}
