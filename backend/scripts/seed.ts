/**
 * Seeds reference data (branches from src/shared + a MAKAUT university stub). Safe to re-run.
 * Usage: pnpm seed   (run inside backend/; reads MONGODB_URI from backend/.env)
 * Academic content (syllabus, PYQs, grading rules) comes from content packs in /content - never hard-coded here.
 */
import { Branch, connectDb, disconnectDb, University } from "#db";
import { BRANCHES } from "#shared";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required");

await connectDb({ uri, appName: "engimeet-seed" });
for (const b of BRANCHES)
  await Branch.updateOne({ code: b.code }, { $setOnInsert: b }, { upsert: true });
await University.updateOne(
  { code: "MAKAUT" },
  {
    $setOnInsert: {
      name: "Maulana Abul Kalam Azad University of Technology",
      code: "MAKAUT",
      state: "West Bengal",
      attendanceRule: 75,
    },
  },
  { upsert: true },
);
console.log(`seeded ${BRANCHES.length} branches + MAKAUT`);
await disconnectDb();
