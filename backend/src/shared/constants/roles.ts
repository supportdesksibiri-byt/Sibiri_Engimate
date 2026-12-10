export const ROLES = ["student", "mentor", "teacher", "collegeAdmin", "platformAdmin"] as const;
export type Role = (typeof ROLES)[number];

/** Roles that must be approved by a college admin before gaining access (SRS F-04). */
export const APPROVAL_REQUIRED_ROLES: readonly Role[] = ["teacher", "mentor"];

export const LANGUAGES = ["en", "bn", "hi"] as const;
export type Language = (typeof LANGUAGES)[number];

export const PLANS = ["free", "pro", "college"] as const;
export type Plan = (typeof PLANS)[number];
