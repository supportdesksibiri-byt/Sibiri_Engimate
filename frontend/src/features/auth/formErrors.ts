import type { ZodError } from "zod";

/** First message per field. */
export const fieldErrors = (error: ZodError) => {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
};

/** Moves keyboard and screen-reader users to the first field with a problem. */
export const focusFirstInvalid = (form: HTMLFormElement) =>
  requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
