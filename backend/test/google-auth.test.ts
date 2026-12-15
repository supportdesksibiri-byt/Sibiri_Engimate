import { generateKeyPairSync } from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import type * as AuthServiceModule from "../src/modules/auth/auth.service";

const { googleLogin, googleRegister } = vi.hoisted(() => ({
  googleLogin: vi.fn(),
  googleRegister: vi.fn(),
}));
vi.mock("../src/modules/auth/auth.service", async (importOriginal) => {
  const original = await importOriginal<typeof AuthServiceModule>();
  return { ...original, authService: { ...original.authService, googleLogin, googleRegister } };
});

const app = createApp();
const endpoint = "/api/v1/auth/google";
const keyId = "test-google-key";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const session = {
  user: { id: "student-id", role: "student" },
  accessToken: "app-access",
  refreshToken: "app-refresh",
};

function stubGoogle(nonce: string, audience = env.GOOGLE_CLIENT_ID) {
  const idToken = jwt.sign(
    { email: "Student@gmail.com", email_verified: true, name: "Test Student", nonce },
    privateKey,
    {
      algorithm: "RS256",
      keyid: keyId,
      issuer: "https://accounts.google.com",
      audience,
      subject: "google-student",
      expiresIn: 300,
    },
  );
  const google = vi.fn(async (input: string) =>
    input.endsWith("/token")
      ? Response.json({ id_token: idToken })
      : Response.json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: keyId }] }),
  );
  vi.stubGlobal("fetch", google);
  return google;
}

beforeEach(() => {
  env.GOOGLE_CLIENT_ID = "test-client";
  env.GOOGLE_CLIENT_SECRET = "test-secret";
  googleLogin.mockReset();
  googleRegister.mockReset();
});

afterEach(() => {
  env.GOOGLE_CLIENT_ID = "";
  env.GOOGLE_CLIENT_SECRET = "";
  vi.unstubAllGlobals();
});

describe("Google sign-in", () => {
  it("advertises whether Google credentials are configured", async () => {
    expect((await request(app).get(`${endpoint}/status`)).body.data).toEqual({ enabled: true });
    env.GOOGLE_CLIENT_SECRET = "";
    expect((await request(app).get(`${endpoint}/status`)).body.data).toEqual({ enabled: false });
  });

  it("rejects a missing or incorrect state before using a Google code", async () => {
    const browser = request.agent(app);
    await browser.get(`${endpoint}/start`).expect(302);
    const google = stubGoogle("unused");
    await browser
      .get(`${endpoint}/callback`)
      .query({ state: "incorrect", code: "invalid" })
      .expect(302)
      .expect("Location", "http://localhost:5173/login?google=failed");
    expect(google).not.toHaveBeenCalled();
    expect(googleLogin).not.toHaveBeenCalled();
  });

  it("preserves the Google registration flow started without upfront consent", async () => {
    const browser = request.agent(app);
    const start = await browser.get(`${endpoint}/start`).expect(302);
    const params = new URL(start.headers.location as string).searchParams;
    expect(params.get("code_challenge_method")).toBe("S256");
    const google = stubGoogle(params.get("nonce")!);
    googleLogin.mockResolvedValue(null);
    googleRegister.mockResolvedValue(session);

    await browser
      .get(`${endpoint}/callback`)
      .query({ state: params.get("state"), code: "code-from-google" })
      .expect(302)
      .expect("Location", "http://localhost:5173/register?via=google");
    expect(googleLogin).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "student@gmail.com",
        sub: "google-student",
        authoritative: true,
      }),
      expect.anything(),
    );
    expect(google.mock.calls[0]![0]).toBe("https://oauth2.googleapis.com/token");
    const profile = await browser.get(`${endpoint}/profile`).expect(200);
    expect(profile.body.data).toEqual({ email: "student@gmail.com", name: "Test Student" });

    const input = {
      name: "Test Student",
      branch: "cse",
      semester: 2,
      email: "override@example.org",
    };
    await browser.post(`${endpoint}/register`).send(input).expect(400);
    await request(app)
      .post(`${endpoint}/register`)
      .send({ ...input, consent: true })
      .expect(401);
    const registered = await browser
      .post(`${endpoint}/register`)
      .send({ ...input, consent: true })
      .expect(200);
    expect(googleRegister).toHaveBeenCalledWith(
      expect.objectContaining({ email: "student@gmail.com" }),
      expect.objectContaining({ role: "student", branch: "cse", semester: 2 }),
      expect.anything(),
    );
    expect(googleRegister.mock.calls[0]![1]).not.toHaveProperty("email");
    expect(registered.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringContaining("em_rt=app-refresh")]),
    );
    await browser.get(`${endpoint}/profile`).expect(401);
  });

  it("creates a first-time student and signs in directly after consent", async () => {
    const browser = request.agent(app);
    await browser.post(`${endpoint}/start`).send({ consent: false }).expect(400);
    const start = await browser.post(`${endpoint}/start`).send({ consent: true }).expect(200);
    const params = new URL(start.body.data.url).searchParams;
    stubGoogle(params.get("nonce")!);
    googleLogin.mockResolvedValue(null);
    googleRegister.mockResolvedValue(session);

    const signedIn = await browser
      .get(`${endpoint}/callback`)
      .query({ state: params.get("state"), code: "new-student" })
      .expect(302)
      .expect("Location", "http://localhost:5173/student");
    expect(googleRegister).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: "google-student",
        email: "student@gmail.com",
        name: "Test Student",
      }),
      null,
      expect.anything(),
    );
    expect(signedIn.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringContaining("em_rt=app-refresh")]),
    );
    await browser.get(`${endpoint}/profile`).expect(401);
  });

  it("signs in an existing student and rejects ID tokens for another application", async () => {
    const browser = request.agent(app);
    const start = await browser.get(`${endpoint}/start`).expect(302);
    const params = new URL(start.headers.location as string).searchParams;
    stubGoogle(params.get("nonce")!, "another-client");
    await browser
      .get(`${endpoint}/callback`)
      .query({ state: params.get("state"), code: "wrong-audience" })
      .expect("Location", "http://localhost:5173/login?google=failed");
    expect(googleLogin).not.toHaveBeenCalled();

    const again = await browser.get(`${endpoint}/start`).expect(302);
    const verified = new URL(again.headers.location as string).searchParams;
    stubGoogle(verified.get("nonce")!);
    googleLogin.mockResolvedValue(session);
    const signedIn = await browser
      .get(`${endpoint}/callback`)
      .query({ state: verified.get("state"), code: "returning-user" })
      .expect("Location", "http://localhost:5173/student");
    expect(signedIn.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringContaining("em_rt=app-refresh")]),
    );
  });
});
