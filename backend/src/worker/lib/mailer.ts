import nodemailer from "nodemailer";
import { env } from "../env";

export const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  pool: true,
  maxConnections: 5,
  ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
});

export const sendMail = (to: string, subject: string, text: string, html?: string) =>
  transport.sendMail({ from: env.MAIL_FROM, to, subject, text, html: html ?? undefined });
