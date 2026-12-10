import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";

const app = createApp();
const login = () =>
  request(app)
    .post("/api/v1/auth/login")
    .send({ email: "a@b.in", password: "whatever1", captchaToken: "token-from-browser" });

// Google is never called from tests.
const google = (reply: () => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(reply));

describe("reCAPTCHA", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is required to log in and to register", async () => {
    for (const path of ["login", "register"]) {
      const res = await request(app)
        .post(`/api/v1/auth/${path}`)
        .send({ email: "a@b.in", password: "Passw0rdOK" });
      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body.error.details)).toContain("captchaToken");
    }
  });

  it("rejects a token that Google refuses", async () => {
    google(async () => Response.json({ success: false }));
    const res = await login();
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("CAPTCHA_INVALID");
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(url).toBe("https://www.google.com/recaptcha/api/siteverify");
    expect(String(init?.body)).toContain("response=token-from-browser");
  });

  it("fails closed when Google cannot be reached", async () => {
    google(async () => {
      throw new Error("offline");
    });
    const res = await login();
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("CAPTCHA_UNAVAILABLE");
  });
});
