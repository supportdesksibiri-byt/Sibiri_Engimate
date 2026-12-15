import type { Job } from "bullmq";
import { AUTH_LIMITS, type EmailJob } from "#shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../src/worker/env";
import { sendMail } from "../src/worker/lib/mailer";
import { processEmail } from "../src/worker/processors/email";

vi.mock("../src/worker/lib/mailer", () => ({ sendMail: vi.fn() }));

const recipient = "student@example.org";
const code = "012345";
const expiry = `This code expires in ${AUTH_LIMITS.otpTtlSeconds / 60} minutes.`;

async function render(data: EmailJob) {
  await processEmail({ data, timestamp: Date.now() } as Job<EmailJob>);
  expect(sendMail).toHaveBeenCalledOnce();
  const [to, subject, text, html, attachments] = vi.mocked(sendMail).mock.calls[0]!;
  expect(to).toBe(data.to);
  expect(html).toContain("<!doctype html>");
  expect(attachments).toEqual([
    expect.objectContaining({
      filename: "engimate-logo.png",
      contentType: "image/png",
      contentDisposition: "inline",
      cid: expect.any(String),
      content: expect.any(Buffer),
    }),
  ]);
  const [logo] = attachments!;
  expect(html).toContain(`<img src="cid:${logo!.cid}"`);
  expect(html).toMatch(/Engi<span[^>]*>Mate<\/span>/);
  return { subject, text, html };
}

beforeEach(() => vi.clearAllMocks());

describe("account email templates", () => {
  it("skips a code that expired while the email was queued", async () => {
    const data: EmailJob = { type: "otp", purpose: "reset", to: recipient, name: "Asha", code };
    const timestamp = Date.now() - AUTH_LIMITS.otpTtlSeconds * 1000;
    await processEmail({ data, timestamp } as Job<EmailJob>);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("keeps the verification code and expiry in both parts, and escapes the recipient name in HTML", async () => {
    const name = `Asha <tag> & "O'Neil"`;
    const { subject, text, html } = await render({
      type: "otp",
      purpose: "verify",
      to: recipient,
      name,
      code,
    });

    expect(subject).toBe("Verify your EngiMate account");
    expect(text).toContain(`Hi ${name},`);
    expect(html).toContain("Hi Asha &lt;tag&gt; &amp; &quot;O&#39;Neil&quot;,");
    expect(html).not.toContain("<tag>");
    expect(text).toContain(`Verification code\n${code}\n${expiry}`);
    expect(html).toContain(code);
    expect(html).toContain(expiry);
  });

  it.each([
    [undefined, "/forgot-password?step=code"],
    [true, "/admin/forgot-password?step=code"],
  ])("keeps the reset destination for admin=%s", async (admin, path) => {
    const { subject, text, html } = await render({
      type: "otp",
      purpose: "reset",
      to: recipient,
      name: "Asha",
      code,
      ...(admin && { admin }),
    });
    const url = new URL(path, env.PUBLIC_WEB_URL).href;

    expect(subject).toBe("Reset your EngiMate password");
    expect(text).toContain(`Password reset code\n${code}\n${expiry}`);
    expect(text).toContain(url);
    expect(html).toContain(`href="${url}"`);
    expect(html).toContain("Continue password reset");
    expect(html).toContain(code);
    expect(html).toContain(expiry);
  });

  it("sends a password change confirmation in both parts without including a code", async () => {
    const { subject, html, text } = await render({
      type: "password-changed",
      to: recipient,
      name: "Asha",
    });
    expect(subject).toBe("Your EngiMate password was changed");
    for (const body of [text, html]) {
      expect(body).toContain("Sign in again on your devices using your new password.");
      expect(body).toContain("If this change was unexpected, reset your password immediately.");
      expect(body).not.toContain("This code expires");
    }
  });
});
