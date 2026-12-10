import type { Role } from "#shared";

declare global {
  namespace Express {
    interface Request {
      id: string;
      user?: { id: string; role: Role; collegeId?: string };
      /** set by tenant middleware; every tenant query must use it */
      tenantId?: string;
    }
  }
}
export {};
