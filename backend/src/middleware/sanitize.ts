import type { RequestHandler } from "express";

/**
 * NoSQL-injection guard. (express-mongo-sanitize is incompatible with Express 5's read-only req.query,
 * so this strips `$`-prefixed and dotted keys from body/query/params in place.)
 */
function clean(value: unknown): void {
  if (!value || typeof value !== "object") return;
  for (const key of Object.keys(value)) {
    const obj = value as Record<string, unknown>;
    if (key.startsWith("$") || key.includes(".")) delete obj[key];
    else clean(obj[key]);
  }
}

export const sanitize: RequestHandler = (req, _res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
