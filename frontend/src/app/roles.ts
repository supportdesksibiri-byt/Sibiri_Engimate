import type { Role } from "@/shared";

/** Landing route for each account role. */
export const homeFor = (role: Role) =>
  ({
    student: "/student",
    mentor: "/student",
    teacher: "/teacher",
    collegeAdmin: "/college",
    platformAdmin: "/admin",
  })[role];
