import { z } from "zod";
import { connectDb, disconnectDb, User } from "#db";

const [emailArg, ...flags] = process.argv.slice(2);
const email = z.string().trim().toLowerCase().email().parse(emailArg);
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required");
const local = /^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1)[:/]/.test(uri);
if (!local && !flags.includes("--remote"))
  throw new Error("Pass --remote to approve a teacher on a remote database");

await connectDb({ uri, appName: "engimate-approve-teacher" });
try {
  const result = await User.updateOne(
    { email, role: "teacher", isVerified: true },
    { $set: { roleApproved: true } },
  );
  if (!result.matchedCount) throw new Error("No email-verified teacher matched that address");
  console.log(`Teacher account approved for ${email}`);
} finally {
  await disconnectDb();
}
