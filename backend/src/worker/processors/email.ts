import type { Job } from "bullmq";
import type { EmailJob } from "#shared";
import { AUTH_LIMITS } from "#shared";
import { sendMail } from "../lib/mailer";

export async function processEmail(job: Job<EmailJob>) {
  const d = job.data;
  switch (d.type) {
    case "otp": {
      const minutes = AUTH_LIMITS.otpTtlSeconds / 60;
      const subject =
        d.purpose === "verify" ? "Verify your EngiMeet account" : "Reset your EngiMeet password";
      const text = `Hi ${d.name},\n\nYour EngiMeet code is ${d.code}. It expires in ${minutes} minutes.\nIf you did not request this, ignore this email.\n\n- Team EngiMeet`;
      return sendMail(d.to, subject, text);
    }
    case "password-changed":
      return sendMail(
        d.to,
        "Your EngiMeet password was changed",
        `Hi ${d.name},\n\nYour password was just changed and all sessions were signed out. If this wasn't you, reset your password immediately.\n\n- Team EngiMeet`,
      );
  }
}
