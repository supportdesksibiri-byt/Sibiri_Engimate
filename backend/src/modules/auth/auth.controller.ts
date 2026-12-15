import type { Request } from "express";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { created, ok } from "../../lib/response";
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from "./auth.cookies";
import { authService } from "./auth.service";

const meta = (req: Request) => ({ ip: req.ip, device: req.header("user-agent") });

export const authController = {
  register: asyncHandler(async (req, res) => created(res, await authService.register(req.body))),

  verify: asyncHandler(async (req, res) => {
    const result = await authService.verifyEmail(req.body, meta(req));
    if ("approvalPending" in result) return ok(res, result);
    const { refreshToken, ...rest } = result;
    setRefreshCookie(res, refreshToken);
    ok(res, rest);
  }),

  login: asyncHandler(async (req, res) => {
    const { refreshToken, ...rest } = await authService.login(req.body, meta(req));
    setRefreshCookie(res, refreshToken);
    req.user = { id: rest.user.id, role: rest.user.role, collegeId: rest.user.collegeId };
    audit(req, "auth.login", { type: "user", id: rest.user.id });
    ok(res, rest);
  }),

  refresh: asyncHandler(async (req, res) => {
    try {
      const { refreshToken, ...rest } = await authService.refresh(
        req.cookies?.[REFRESH_COOKIE],
        meta(req),
      );
      setRefreshCookie(res, refreshToken);
      ok(res, rest);
    } catch (e) {
      clearRefreshCookie(res);
      throw e;
    }
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.cookies?.[REFRESH_COOKIE]);
    clearRefreshCookie(res);
    ok(res, { loggedOut: true });
  }),

  forgot: asyncHandler(async (req, res) => {
    await authService.forgot(req.body.email);
    ok(res, { message: "If an account exists, a code has been sent." });
  }),

  verifyReset: asyncHandler(async (req, res) => ok(res, await authService.verifyReset(req.body))),

  reset: asyncHandler(async (req, res) => {
    await authService.reset(req.body);
    clearRefreshCookie(res);
    ok(res, { message: "Password updated. Please log in." });
  }),
};
