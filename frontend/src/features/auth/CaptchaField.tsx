import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/lib/theme";
import { loadRecaptcha, SITE_KEY } from "./recaptcha";

/** Google tokens are single use, so call `refresh` after every failed submit. */
export function useCaptcha() {
  const [token, setToken] = useState("");
  const [version, setVersion] = useState(0);
  return {
    token,
    setToken,
    version,
    refresh: () => {
      setToken("");
      setVersion((v) => v + 1);
    },
  };
}

/** Google reCAPTCHA v2 "I'm not a robot" checkbox. */
export function CaptchaField({
  captcha,
  error,
}: {
  captcha: ReturnType<typeof useCaptcha>;
  error?: string;
}) {
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const { setToken, version } = captcha;

  // A widget's theme and language cannot be changed, so a fresh one is drawn when they do.
  useEffect(() => {
    const parent = box.current;
    if (!parent) return;
    let cancelled = false;
    const host = document.createElement("div");
    parent.replaceChildren(host);
    setToken("");
    setFailed(false);
    loadRecaptcha(i18n.language)
      .then((grecaptcha) => {
        if (cancelled) return;
        grecaptcha.render(host, {
          sitekey: SITE_KEY,
          theme,
          // the normal widget is 304px wide
          size: parent.clientWidth > 0 && parent.clientWidth < 304 ? "compact" : "normal",
          callback: setToken,
          "expired-callback": () => setToken(""),
          "error-callback": () => setFailed(true),
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      host.remove();
    };
  }, [theme, version, i18n.language, setToken]);

  const message = failed ? t("auth.captchaFailed") : error;
  return (
    <div className="space-y-1.5">
      {/* light color-scheme stops browsers painting Google's iframe white around its dark theme */}
      <div ref={box} className="min-h-[78px] [color-scheme:light]" />
      {message && (
        <p role="alert" tabIndex={-1} aria-invalid="true" className="text-xs font-medium text-warn">
          {message}
        </p>
      )}
    </div>
  );
}
