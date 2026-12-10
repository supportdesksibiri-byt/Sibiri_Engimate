/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API base URL. Empty = same-origin "/api/v1" (dev proxy / Nginx). */
  readonly VITE_API_URL?: string;
  readonly VITE_RECAPTCHA_SITE_KEY?: string;
}
