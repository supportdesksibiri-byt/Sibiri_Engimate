/**
 * Creates (or resets the password of) the platform admin from ADMIN_EMAIL / ADMIN_PASSWORD.
 * Usage: pnpm create-admin            (local database)
 *        pnpm create-admin --remote   (required for any non-local database, e.g. Atlas)
 * Admins are never created through public sign-up.
 */
import bcrypt from "bcrypt";
import { connectDb, disconnectDb, User } from "#db";
import { accountSchema, AUTH_LIMITS } from "#shared";

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "EngiMate Admin" } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is required");

const input = accountSchema.safeParse({
  name: ADMIN_NAME,
  email: ADMIN_EMAIL,
  password: ADMIN_PASSWORD,
});
if (!input.success || input.data.password.length < 12)
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters, letters and numbers)");

const local = /^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1)[:/]/.test(MONGODB_URI);
if (!local && !process.argv.includes("--remote"))
  throw new Error("MONGODB_URI is not local. Re-run with --remote if you really mean it.");

await connectDb({ uri: MONGODB_URI, appName: "engimate-create-admin" });
const { name, email, password } = input.data;

const existing = await User.findOne({ email });
if (existing && existing.role !== "platformAdmin") {
  await disconnectDb();
  throw new Error(`${email} already belongs to a ${existing.role} account; not changing it`);
}
await User.updateOne(
  { email },
  {
    $set: {
      name,
      passwordHash: await bcrypt.hash(password, AUTH_LIMITS.bcryptCost),
      role: "platformAdmin",
      roleApproved: true,
      isVerified: true,
    },
    $setOnInsert: { consentAt: new Date() },
  },
  { upsert: true },
);
console.log(`${existing ? "updated" : "created"} platform admin ${email}`);
await disconnectDb();
