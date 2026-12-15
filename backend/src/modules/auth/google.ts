import { createHash, createPublicKey } from "node:crypto";
import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env, isProd } from "../../config/env";
import { randomToken, safeEqual } from "../../lib/crypto";
import { AppError, unauthorized } from "../../lib/errors";

const AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"] as const;
const LIFETIME_SECONDS = 10 * 60;
export const GOOGLE_STATE_COOKIE = "em_google_state";
export const GOOGLE_PROFILE_COOKIE = "em_google_profile";
export const googleCookie: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/api/v1/auth/google",
};
export const googleCookieAge = LIFETIME_SECONDS * 1000;

export const googleRedirectUri = () =>
  env.GOOGLE_REDIRECT_URI || new URL("/api/v1/auth/google/callback", env.PUBLIC_WEB_URL).href;
export const googleEnabled = () => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

const stateSchema = z.object({
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
  consent: z.boolean().default(false),
});
const profileSchema = z.object({
  sub: z.string().min(1).max(255),
  email: z.email().max(254),
  name: z.string().max(80),
});
const claimsSchema = profileSchema.omit({ name: true }).extend({
  aud: z.string(),
  azp: z.string().optional(),
  email_verified: z.literal(true),
  name: z.string().optional(),
  hd: z.string().min(1).optional(),
  nonce: z.string(),
  exp: z.number().int(),
});

function seal(value: object, audience: "google-state" | "google-profile") {
  return jwt.sign(value, env.JWT_ACCESS_SECRET, {
    issuer: "engimeet",
    audience,
    expiresIn: LIFETIME_SECONDS,
  });
}

function unseal<T>(
  token: unknown,
  audience: "google-state" | "google-profile",
  schema: z.ZodType<T>,
): T {
  try {
    if (typeof token !== "string") throw unauthorized();
    return schema.parse(
      jwt.verify(token, env.JWT_ACCESS_SECRET, {
        issuer: "engimeet",
        audience,
        algorithms: ["HS256"],
      }),
    );
  } catch {
    throw unauthorized("Continue with Google again to start a new sign-in.");
  }
}

export const sealGoogleProfile = (profile: z.infer<typeof profileSchema>) =>
  seal(profile, "google-profile");
export const readGoogleProfile = (cookie: unknown) =>
  unseal(cookie, "google-profile", profileSchema);

export function beginGoogle(consent = false) {
  if (!googleEnabled())
    throw new AppError(503, "GOOGLE_UNAVAILABLE", "Google sign-in is unavailable.");
  const proof = { state: randomToken(), nonce: randomToken(), verifier: randomToken(), consent };
  const url = new URL(AUTHORIZATION_URL);
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state: proof.state,
    nonce: proof.nonce,
    code_challenge: createHash("sha256").update(proof.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.href, cookie: seal(proof, "google-state") };
}

export function verifyGoogleState(cookie: unknown, state: unknown) {
  const proof = unseal(cookie, "google-state", stateSchema);
  if (typeof state !== "string" || !safeEqual(state, proof.state))
    throw unauthorized("Invalid Google sign-in state.");
  return proof;
}

const keysSchema = z.object({
  keys: z.array(z.object({ kid: z.string(), kty: z.literal("RSA"), n: z.string(), e: z.string() })),
});
let keyCache: { keys: z.infer<typeof keysSchema>["keys"]; expires: number } | undefined;

async function googleKey(kid: string) {
  const cached =
    keyCache && keyCache.expires > Date.now() && keyCache.keys.find((key) => key.kid === kid);
  if (cached) return createPublicKey({ key: cached, format: "jwk" });

  const response = await fetch(KEYS_URL, { redirect: "error", signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error("Google signing keys unavailable");
  const { keys } = keysSchema.parse(await response.json());
  const maxAge = Number(
    response.headers.get("cache-control")?.match(/(?:^|,\s*)max-age=(\d+)/)?.[1] ?? 300,
  );
  keyCache = { keys, expires: Date.now() + Math.min(maxAge, 86400) * 1000 };
  const key = keys.find((candidate) => candidate.kid === kid);
  if (!key) throw unauthorized("Unrecognized Google signing key.");
  return createPublicKey({ key, format: "jwk" });
}

export async function exchangeGoogleCode(code: string, proof: z.infer<typeof stateSchema>) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
      code_verifier: proof.verifier,
    }),
  });
  if (!response.ok) throw unauthorized("Could not verify the Google authorization code.");
  const { id_token } = z.object({ id_token: z.string().max(10000) }).parse(await response.json());
  const header = jwt.decode(id_token, { complete: true })?.header;
  if (!header?.kid || header.alg !== "RS256") throw unauthorized("Invalid Google ID token.");
  const key = await googleKey(header.kid);
  const claims = claimsSchema.parse(
    jwt.verify(id_token, key, {
      algorithms: ["RS256"],
      audience: env.GOOGLE_CLIENT_ID,
      issuer: [...ISSUERS],
    }),
  );
  if (claims.azp && claims.azp !== env.GOOGLE_CLIENT_ID)
    throw unauthorized("Invalid Google ID token audience.");
  if (!safeEqual(claims.nonce, proof.nonce)) throw unauthorized("Invalid Google sign-in nonce.");
  const email = claims.email.toLowerCase();
  return {
    sub: claims.sub,
    email,
    name: claims.name?.trim().slice(0, 80) ?? "",
    authoritative: email.endsWith("@gmail.com") || Boolean(claims.hd),
  };
}
