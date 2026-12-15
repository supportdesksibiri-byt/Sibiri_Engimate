import nodemailer, { type SendMailOptions } from "nodemailer";
import { readSmtpConfig } from "./smtpConfig";

const config = readSmtpConfig(process.env);
export const transport = nodemailer.createTransport(config.transport);

export const sendMail = (
  to: string,
  subject: string,
  text: string,
  html?: string,
  attachments?: SendMailOptions["attachments"],
) => transport.sendMail({ from: config.from, to, subject, text, html, attachments });
