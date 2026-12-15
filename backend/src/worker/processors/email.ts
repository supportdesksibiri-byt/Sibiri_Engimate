import type { Job } from "bullmq";
import type { EmailJob } from "#shared";
import { AUTH_LIMITS } from "#shared";
import { env } from "../env";
import { renderAccountEmail } from "../lib/accountEmail";
import { sendMail } from "../lib/mailer";

function accountEmail(data: EmailJob) {
  if (data.type === "password-changed") {
    return renderAccountEmail({
      name: data.name,
      subject: "Your EngiMate password was changed",
      preheader: "A confirmation for your EngiMate account.",
      intro:
        "Your EngiMate password was changed. Sign in again on your devices using your new password.",
      note: "If this change was unexpected, reset your password immediately.",
    });
  }

  const code = {
    value: data.code,
    expiry: `This code expires in ${AUTH_LIMITS.otpTtlSeconds / 60} minutes.`,
  };
  const note = "If this request was unexpected, you can ignore this email.";

  if (data.purpose === "verify") {
    return renderAccountEmail({
      name: data.name,
      subject: "Verify your EngiMate account",
      preheader: "Your email verification code is ready.",
      intro:
        "Enter the code below to verify your email address and finish setting up your EngiMate account.",
      code: { label: "Verification code", ...code },
      note,
    });
  }

  const path = data.admin ? "/admin/forgot-password" : "/forgot-password";
  return renderAccountEmail({
    name: data.name,
    subject: "Reset your EngiMate password",
    preheader: "Your password reset code is ready.",
    intro: "Enter your registered email address and the code below on the password reset page.",
    code: { label: "Password reset code", ...code },
    action: {
      label: "Continue password reset",
      url: new URL(`${path}?step=code`, env.PUBLIC_WEB_URL).href,
    },
    note,
  });
}

export async function processEmail(job: Job<EmailJob>) {
  // Queued codes can expire while the worker or relay is unavailable.
  if (job.data.type === "otp" && job.timestamp <= Date.now() - AUTH_LIMITS.otpTtlSeconds * 1000)
    return;

  const { subject, text, html, attachments } = accountEmail(job.data);
  return sendMail(job.data.to, subject, text, html, attachments);
}
