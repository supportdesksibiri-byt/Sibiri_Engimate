import { Router } from "express";
import {
  forgotSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  verifyResetSchema,
} from "#shared";
import { authLimiter, loginLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { authController as c } from "./auth.controller";
import { requireCaptcha } from "./captcha";

export const authRouter = Router();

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
authRouter.post("/forgot", authLimiter, validate({ body: forgotSchema }), c.forgot);
authRouter.post("/verify-reset", authLimiter, validate({ body: verifyResetSchema }), c.verifyReset);
authRouter.post("/reset", authLimiter, validate({ body: resetPasswordSchema }), c.reset);
