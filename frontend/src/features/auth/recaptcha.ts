type Grecaptcha = {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      theme: "light" | "dark";
      size: "normal" | "compact";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => number;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
    onRecaptchaReady?: () => void;
  }
}

/** Google's published test key (always passes). Production builds need a real one. */
const TEST_SITE_KEY = "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI";
export const SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY || (import.meta.env.DEV ? TEST_SITE_KEY : "");

let loading: Promise<Grecaptcha> | null = null;

/** Adds Google's script once, only on pages that need it. A failed load can be retried. */
export function loadRecaptcha(language: string): Promise<Grecaptcha> {
  if (!SITE_KEY) return Promise.reject(new Error("VITE_RECAPTCHA_SITE_KEY is not set"));
  loading ??= new Promise((resolve, reject) => {
    window.onRecaptchaReady = () => resolve(window.grecaptcha!);
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?onload=onRecaptchaReady&render=explicit&hl=${encodeURIComponent(language)}`;
    script.async = true;
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Could not load reCAPTCHA"));
    };
    document.head.append(script);
  });
  return loading;
}
