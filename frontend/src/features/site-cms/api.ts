import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { DEFAULT_SITE_CONFIG } from "./defaults";
import type { SiteConfig } from "./types";

let cachedConfig: SiteConfig = DEFAULT_SITE_CONFIG;
const listeners = new Set<(c: SiteConfig) => void>();

function publishConfig(next: SiteConfig) {
  cachedConfig = next;
  for (const fn of listeners) fn(next);
}

export const siteCmsApi = {
  getPublic: () => api.request<SiteConfig>("/site"),
  getAdmin: () => api.request<SiteConfig>("/admin/site"),
  update: async (config: SiteConfig) => {
    const saved = await api.request<SiteConfig>("/admin/site", { method: "PUT", json: config });
    publishConfig(saved);
    return saved;
  },
  reset: async () => {
    const reset = await api.request<SiteConfig>("/admin/site/reset", { method: "POST" });
    publishConfig(reset);
    return reset;
  },
};

/** Loads admin-managed public site config with instant default fallback. */
export function useSiteConfig() {
  const [config, setConfig] = useState<SiteConfig>(cachedConfig);

  useEffect(() => {
    listeners.add(setConfig);
    let cancelled = false;
    siteCmsApi
      .getPublic()
      .then((remote) => {
        if (!cancelled && remote?.hero && remote?.pricing) publishConfig(remote);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      listeners.delete(setConfig);
    };
  }, []);

  return config;
}
