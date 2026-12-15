import { Router, type Request } from "express";
import { ipKeyGenerator } from "express-rate-limit";
import {
  forgotSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  verifyResetSchema,
} from "#shared";
import { authLimiter, createLimiter, loginLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { authController as c } from "./auth.controller";
import { requireCaptcha } from "./captcha";
import { googleRouter } from "./google.routes";

export const authRouter = Router();
const resetEmailKey = (req: Request) => `${ipKeyGenerator(req.ip ?? "")}:${req.body.email}`;
const forgotLimiter = createLimiter({
  name: "reset-email",
  windowMs: 15 * 60_000,
  limit: 5,
  key: resetEmailKey,
});
const verifyResetLimiter = createLimiter({
  name: "reset-code",
  windowMs: 15 * 60_000,
  limit: 10,
  key: resetEmailKey,
});
const resetLimiter = createLimiter({ name: "reset-password", windowMs: 15 * 60_000, limit: 15 });

authRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
authRouter.use("/google", googleRouter);

authRouter.post(
  "/register",
  authLimiter,
  validate({ body: registerSchema }),
  requireCaptcha,
  c.register,
);
authRouter.post("/verify", authLimiter, validate({ body: verifyOtpSchema }), c.verify);
authRouter.post("/login", loginLimiter, validate({ body: loginSchema }), requireCaptcha, c.login);
authRouter.post("/refresh", c.refresh);
authRouter.post("/logout", c.logout);
authRouter.post("/forgot", validate({ body: forgotSchema }), forgotLimiter, c.forgot);
authRouter.post(
  "/verify-reset",
  validate({ body: verifyResetSchema }),
  verifyResetLimiter,
  c.verifyReset,
);
authRouter.post("/reset", validate({ body: resetPasswordSchema }), resetLimiter, c.reset);
