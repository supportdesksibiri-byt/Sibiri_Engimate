import { createApiClient, type AuthResult } from "@/lib/api-client";

type Listener = (s: AuthResult | null) => void;
let sessionListener: Listener | undefined;

/** The auth provider registers itself here so refreshed sessions flow into React state. */
export const setSessionListener = (fn: Listener) => {
  sessionListener = fn;
};

export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL || "/api/v1",
  onSession: (s) => sessionListener?.(s),
});
