import mongoose, { type Model, type Schema } from "mongoose";

/** Hot-reload / multi-import safe model registration. */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}
export const { ObjectId } = mongoose.Schema.Types;
