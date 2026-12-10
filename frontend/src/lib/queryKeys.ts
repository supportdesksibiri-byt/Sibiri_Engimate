/** Central query-key factory so cache invalidation stays consistent. */
export const qk = {
  me: ["me"] as const,
  universities: ["universities"] as const,
  branches: ["branches"] as const,
  subjects: (branchId: string, semester: number) => ["subjects", branchId, semester] as const,
};
