import { api } from "@/lib/api";

export type Kind = "assignment" | "report" | "email";
export type Review = {
  summary: string;
  fixes: { wrong: string; right: string; why?: string }[];
  suggestions: string[];
};

export const writingApi = {
  /** takes a while: the AI reads the text */
  check: (draft: { kind: Kind; text: string }) =>
    api.request<Review>("/me/writing/check", { method: "POST", json: draft }),
};
