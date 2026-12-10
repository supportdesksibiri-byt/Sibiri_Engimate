import type { Schema } from "mongoose";

/** Adds `deletedAt` and hides soft-deleted docs from find* by default. */
export function softDeletePlugin(schema: Schema) {
  schema.add({ deletedAt: { type: Date, default: null } });
  for (const op of ["find", "findOne", "countDocuments"] as const) {
    schema.pre(
      op,
      function (this: {
        getFilter(): Record<string, unknown>;
        getOptions(): Record<string, unknown>;
        where(f: object): unknown;
      }) {
        if (this.getOptions().withDeleted) return;
        if (this.getFilter().deletedAt === undefined) this.where({ deletedAt: null });
      },
    );
  }
}
