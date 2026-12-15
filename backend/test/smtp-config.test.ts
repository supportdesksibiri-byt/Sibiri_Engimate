import { describe, expect, it } from "vitest";
import { readSmtpConfig } from "../src/worker/lib/smtpConfig";

const legacy = {
  MAIL_MAILER: "smtp",
  MAIL_HOST: "smtp.example.org",
  MAIL_PORT: "465",
  MAIL_ENCRYPTION: "ssl",
  MAIL_USERNAME: "mailer@example.org",
  MAIL_PASSWORD: "test password",
  MAIL_FROM_ADDRESS: "notices@example.org",
  MAIL_FROM_NAME: "EngiMate",
};

describe("SMTP configuration", () => {
  it("loads the legacy relay credentials, implicit TLS, and sender identity", () => {
    expect(readSmtpConfig(legacy)).toMatchObject({
      from: { address: "notices@example.org", name: "EngiMate" },
      transport: {
        host: "smtp.example.org",
        port: 465,
        secure: true,
        requireTLS: false,
        auth: { user: "mailer@example.org", pass: "test password" },
      },
    });
  });

  it("keeps credentials scoped to their relay when SMTP settings override legacy settings", () => {
    const config = readSmtpConfig({
      ...legacy,
      SMTP_HOST: " localhost ",
      SMTP_PORT: "1025",
      MAIL_FROM: "EngiMate <local@example.org>",
    });
    expect(config.from).toBe("EngiMate <local@example.org>");
    expect(config.transport).toMatchObject({ host: "localhost", port: 1025, secure: false });
    expect(config.transport).not.toHaveProperty("auth");
  });

  it("requires STARTTLS when the relay is explicitly configured for it", () => {
    expect(
      readSmtpConfig({ ...legacy, MAIL_PORT: "587", MAIL_ENCRYPTION: "tls" }).transport,
    ).toMatchObject({ port: 587, secure: false, requireTLS: true });
  });

  it("resolves the common legacy sender name placeholder", () => {
    expect(readSmtpConfig({ ...legacy, MAIL_FROM_NAME: "${APP_NAME}" }).from).toEqual({
      address: "notices@example.org",
      name: "EngiMate",
    });
    expect(
      readSmtpConfig({ ...legacy, MAIL_FROM_NAME: "${APP_NAME}", APP_NAME: "EngiMate Lab" }).from,
    ).toEqual({ address: "notices@example.org", name: "EngiMate Lab" });
  });

  it("uses the development relay by default and rejects invalid explicit ports", () => {
    expect(readSmtpConfig({ SMTP_PORT: "" }).transport).toMatchObject({
      host: "localhost",
      port: 1025,
      secure: false,
    });
    expect(() => readSmtpConfig({ MAIL_HOST: "smtp.example.org", MAIL_PORT: "0" })).toThrow();
  });
});
