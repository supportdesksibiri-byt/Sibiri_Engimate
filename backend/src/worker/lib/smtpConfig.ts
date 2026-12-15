import { z } from "zod";

const nonEmpty = (value: string | undefined) => value?.trim() || undefined;

const transportSchema = z.object({
  host: z.string().default("localhost"),
  port: z.coerce.number().int().min(1).max(65_535).optional(),
  encryption: z.enum(["auto", "none", "null", "ssl", "tls", "starttls"]).default("auto"),
});

export function readSmtpConfig(environment: NodeJS.ProcessEnv) {
  // Select the transport settings together so credentials only go to their configured host.
  const native = Boolean(
    nonEmpty(environment.SMTP_HOST) ||
    nonEmpty(environment.SMTP_PORT) ||
    nonEmpty(environment.SMTP_USER) ||
    environment.SMTP_PASS ||
    nonEmpty(environment.SMTP_ENCRYPTION),
  );
  const mailer = nonEmpty(environment.MAIL_MAILER)?.toLowerCase();
  const legacy = !native && (!mailer || mailer === "smtp");

  const { host, port, encryption } = transportSchema.parse({
    host: nonEmpty(legacy ? environment.MAIL_HOST : environment.SMTP_HOST),
    port: nonEmpty(legacy ? environment.MAIL_PORT : environment.SMTP_PORT),
    encryption: nonEmpty(
      legacy ? environment.MAIL_ENCRYPTION : environment.SMTP_ENCRYPTION,
    )?.toLowerCase(),
  });
  const requireTLS = encryption === "tls" || encryption === "starttls";
  const smtpPort = port ?? (encryption === "ssl" ? 465 : requireTLS ? 587 : 1025);
  const user = nonEmpty(legacy ? environment.MAIL_USERNAME : environment.SMTP_USER);
  const pass = legacy ? environment.MAIL_PASSWORD : environment.SMTP_PASS;

  const address = nonEmpty(environment.MAIL_FROM_ADDRESS);
  const appName = nonEmpty(environment.APP_NAME) ?? "EngiMate";
  const name = nonEmpty(environment.MAIL_FROM_NAME)?.replaceAll("${APP_NAME}", () => appName) ?? "";
  const from =
    nonEmpty(environment.MAIL_FROM) ??
    (address ? { address, name } : "EngiMate <no-reply@engimeet.in>");

  return {
    from,
    transport: {
      host,
      port: smtpPort,
      secure: encryption === "ssl" || (!requireTLS && smtpPort === 465),
      requireTLS,
      pool: true as const,
      maxConnections: 5,
      dnsTimeout: 10_000,
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 60_000,
      ...(user && { auth: { user, pass: pass ?? "" } }),
    },
  };
}
