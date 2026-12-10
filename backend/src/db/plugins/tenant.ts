import { Schema } from "mongoose";

/**
 * College isolation (TDD 11.2). Adds `collegeId` and refuses any tenant query
 * that does not filter by it. Pass `{ skipTenant: true }` for deliberate
 * platform-admin / system queries.
 */
const GUARDED = [
  "find",
  "findOne",
  "findOneAndUpdate",
  "findOneAndDelete",
  "updateOne",
  "updateMany",
  "deleteOne",
  "deleteMany",
  "countDocuments",
] as const;

export class TenantScopeError extends Error {
  constructor(model: string) {
    super(`Tenant query on "${model}" is missing collegeId`);
    this.name = "TenantScopeError";
  }
}

export function tenantPlugin(schema: Schema) {
  if (!schema.path("collegeId")) {
    schema.add({
      collegeId: { type: Schema.Types.ObjectId, ref: "College", required: true, index: true },
    });
  }
  for (const op of GUARDED) {
    schema.pre(
      op,
      function (this: {
        getFilter(): Record<string, unknown>;
        getOptions(): Record<string, unknown>;
        model: { modelName: string };
      }) {
        if (this.getOptions().skipTenant) return;
        if (this.getFilter().collegeId === undefined)
          throw new TenantScopeError(this.model.modelName);
      },
    );
  }
}
