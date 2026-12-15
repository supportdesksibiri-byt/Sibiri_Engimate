import { api } from "@/lib/api";

export type Year = { year: number; skills: string[]; projects: string[]; prepare: string[] };
export type Plan = { branch: string; goal: string; years: Year[] };

export const careerApi = {
  plan: () => api.request<Plan | null>("/me/career"),
  /** takes a while: the AI writes the plan */
  make: (input: { goal: string }) =>
    api.request<Plan>("/me/career", { method: "POST", json: input }),
};
