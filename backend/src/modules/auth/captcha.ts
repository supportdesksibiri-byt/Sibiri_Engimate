import type { RequestHandler } from "express";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { asyncHandler } from "../../lib/asyncHandler";
import { AppError } from "../../lib/errors";

const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

const unavailable = () =>
  new AppError(503, "CAPTCHA_UNAVAILABLE", "Verification is unavailable. Try again shortly.");

/** Checks the Google reCAPTCHA v2 token with Google. Tokens are single use. Fails closed. */
export const requireCaptcha: RequestHandler = asyncHandler(async (req, _res, next) => {
  const { captchaToken } = req.body as { captchaToken: string };
  let result: { success?: boolean; "error-codes"?: string[] };
  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret: env.RECAPTCHA_SECRET_KEY, response: captchaToken }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`siteverify answered ${response.status}`);
    result = (await response.json()) as typeof result;
  } catch (err) {
    logger.error({ err }, "reCAPTCHA check could not be completed");
    throw unavailable();
  }
  if (!result.success) {
    // e.g. invalid-input-secret means the server key is wrong
    logger.warn({ errors: result["error-codes"] }, "reCAPTCHA rejected");
    throw new AppError(400, "CAPTCHA_INVALID", "Verification failed. Tick the box again.");
  }
  next();
});
