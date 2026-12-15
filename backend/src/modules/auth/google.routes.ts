import { Router, type Response } from "express";
import { z } from "zod";
import { googleRegisterSchema } from "#shared";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { AppError, unauthorized } from "../../lib/errors";
import { ok } from "../../lib/response";
import { createLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { setRefreshCookie } from "./auth.cookies";
import { authService } from "./auth.service";
import {
  beginGoogle,
  exchangeGoogleCode,
  GOOGLE_PROFILE_COOKIE,
  GOOGLE_STATE_COOKIE,
  googleCookie,
  googleCookieAge,
  googleEnabled,
  readGoogleProfile,
  sealGoogleProfile,
  verifyGoogleState,
} from "./google";

export const googleRouter = Router();
const limiter = createLimiter({ name: "google-auth", limit: 30, windowMs: 15 * 60_000 });
const cookieOptions = { ...googleCookie, maxAge: googleCookieAge };
const web = (path: string) => new URL(path, env.PUBLIC_WEB_URL).href;

function startGoogle(res: Response, consent = false) {
  const result = beginGoogle(consent);
  res.clearCookie(GOOGLE_PROFILE_COOKIE, googleCookie);
  res.cookie(GOOGLE_STATE_COOKIE, result.cookie, cookieOptions);
  return result.url;
}

googleRouter.use((_req, res, next) => {
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  next();
});

googleRouter.get("/status", (_req, res) => ok(res, { enabled: googleEnabled() }));

googleRouter.get("/start", limiter, (_req, res) => {
  if (!googleEnabled()) return res.redirect(web("/login?google=unavailable"));
  res.redirect(startGoogle(res));
});

googleRouter.post(
  "/start",
  limiter,
  validate({ body: z.object({ consent: z.literal(true) }) }),
  (_req, res) => ok(res, { url: startGoogle(res, true) }),
);

googleRouter.get(
  "/callback",
  limiter,
  asyncHandler(async (req, res) => {
    res.clearCookie(GOOGLE_STATE_COOKIE, googleCookie);
    try {
      if (!googleEnabled()) return res.redirect(web("/login?google=unavailable"));
      const proof = verifyGoogleState(req.cookies?.[GOOGLE_STATE_COOKIE], req.query.state);
      if (req.query.error === "access_denied") return res.redirect(web("/login?google=cancelled"));
      const code = req.query.code;
      if (typeof code !== "string" || code.length > 2048 || !code) throw unauthorized();

      const identity = await exchangeGoogleCode(code, proof);
      const meta = { ip: req.ip, device: req.header("user-agent") };
      let session = await authService.googleLogin(identity, meta);
      if (!session && proof.consent) {
        session = await authService.googleRegister(identity, null, meta);
      }
      if (!session) {
        const { sub, email, name } = identity;
        res.cookie(GOOGLE_PROFILE_COOKIE, sealGoogleProfile({ sub, email, name }), cookieOptions);
        return res.redirect(web("/register?via=google"));
      }
      setRefreshCookie(res, session.refreshToken);
      req.user = { id: session.user.id, role: session.user.role };
      audit(req, "auth.login", { type: "user", id: session.user.id });
      return res.redirect(web("/student"));
    } catch (error) {
      const code = error instanceof AppError ? error.code : "GOOGLE_CALLBACK_FAILED";
      if (!(error instanceof AppError)) logger.warn({ code }, "Google sign-in could not finish");
      const reason =
        code === "CONFLICT"
          ? "existing"
          : code === "GOOGLE_EMAIL_UNSUPPORTED"
            ? "email"
            : code === "ACCOUNT_BLOCKED"
              ? "blocked"
              : "failed";
      return res.redirect(web(`/login?google=${reason}`));
    }
  }),
);

googleRouter.get("/profile", limiter, (req, res) => {
  if (!googleEnabled()) throw unauthorized();
  const { email, name } = readGoogleProfile(req.cookies?.[GOOGLE_PROFILE_COOKIE]);
  ok(res, { email, name });
});

googleRouter.post(
  "/register",
  limiter,
  validate({ body: googleRegisterSchema }),
  asyncHandler(async (req, res) => {
    if (!googleEnabled()) throw unauthorized();
    const profile = readGoogleProfile(req.cookies?.[GOOGLE_PROFILE_COOKIE]);
    const { refreshToken, ...session } = await authService.googleRegister(profile, req.body, {
      ip: req.ip,
      device: req.header("user-agent"),
    });
    res.clearCookie(GOOGLE_PROFILE_COOKIE, googleCookie);
    setRefreshCookie(res, refreshToken);
    ok(res, session);
  }),
);
