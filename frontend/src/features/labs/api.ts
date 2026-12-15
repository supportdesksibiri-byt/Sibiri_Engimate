import { api } from "@/lib/api";

export type Viva = { questions: { question: string; answer: string }[] };

export const labsApi = {
  /** takes a while: the AI writes the questions */
  viva: (input: { experiment: string }) =>
    api.request<Viva>("/me/viva", { method: "POST", json: input }),
};
