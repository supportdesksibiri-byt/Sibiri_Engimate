const MB = 1024 * 1024;

/** Upload purposes and their limits (TDD 10.2). */
export const UPLOAD_POLICIES = {
  document: {
    maxBytes: 20 * MB,
    mime: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
  },
  image: { maxBytes: 5 * MB, mime: ["image/jpeg", "image/png", "image/webp"] },
  audio: {
    maxBytes: 200 * MB,
    mime: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/wav", "audio/webm"],
  },
} as const;
export type UploadPurpose = keyof typeof UPLOAD_POLICIES;

export const AUTH_LIMITS = {
  otpLength: 6,
  otpTtlSeconds: 5 * 60,
  otpMaxAttempts: 5,
  otpResendCooldownSeconds: 60,
  accessTokenTtlSeconds: 15 * 60,
  refreshTokenTtlSeconds: 7 * 24 * 60 * 60,
  resetTokenTtlSeconds: 10 * 60,
  bcryptCost: 12,
} as const;

export const PAGINATION = { defaultLimit: 20, maxLimit: 50 } as const;
