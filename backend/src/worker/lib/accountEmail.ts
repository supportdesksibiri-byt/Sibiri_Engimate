import { readFileSync } from "node:fs";

type AccountEmail = {
  subject: string;
  preheader: string;
  name: string;
  intro: string;
  note: string;
  code?: { label: string; value: string; expiry: string };
  action?: { label: string; url: string };
};

const logo = {
  filename: "engimate-logo.png",
  content: readFileSync(new URL("./email-assets/engimate-logo.png", import.meta.url)),
  contentType: "image/png",
  contentDisposition: "inline" as const,
  cid: "engimate-logo@engimeet.in",
};

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function renderAccountEmail({
  subject,
  preheader,
  name,
  intro,
  note,
  code,
  action,
}: AccountEmail) {
  const greeting = name.trim() ? `Hi ${name.trim()},` : "Hello,";
  const text = [
    greeting,
    intro,
    code && `${code.label}\n${code.value}\n${code.expiry}`,
    action && `${action.label}\n${action.url}`,
    note,
    "The EngiMate team",
  ]
    .filter(Boolean)
    .join("\n\n");

  const codeBlock = code
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
        <tr>
          <td align="center" bgcolor="#f1e6fa" style="padding:18px 12px;border:1px solid #e6ddf1;border-radius:12px;">
            <p style="margin:0 0 6px;color:#4a148c;font-size:14px;line-height:21px;font-weight:700;">${escapeHtml(code.label)}</p>
            <p dir="ltr" style="margin:0 0 6px;color:#2a0f4a;font-family:Consolas,Monaco,monospace;font-size:32px;line-height:40px;letter-spacing:5px;font-weight:700;">${escapeHtml(code.value)}</p>
            <p style="margin:0;color:#5b5070;font-size:14px;line-height:21px;">${escapeHtml(code.expiry)}</p>
          </td>
        </tr>
      </table>`
    : "";

  let actionBlock = "";
  if (action) {
    const url = escapeHtml(action.url);
    actionBlock = `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 12px;">
        <tr>
          <td bgcolor="#6a1b9a" style="border-radius:8px;">
            <a href="${url}" style="display:inline-block;padding:12px 20px;border:1px solid #6a1b9a;border-radius:8px;color:#ffffff;font-size:16px;line-height:22px;font-weight:700;text-decoration:none;">${escapeHtml(action.label)}</a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 24px;color:#5b5070;font-size:14px;line-height:21px;">
        Direct link<br>
        <a href="${url}" style="color:#6a1b9a;overflow-wrap:anywhere;word-break:break-word;">${url}</a>
      </p>`;
  }

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f7f4fc;">
    <div aria-hidden="true" style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f7f4fc">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <!--[if mso]><table role="presentation" width="560" cellspacing="0" cellpadding="0"><tr><td><![endif]-->
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif;">
            <tr>
              <td bgcolor="#2a0f4a" style="padding:16px 24px;border-top:4px solid #ffb300;border-radius:14px 14px 0 0;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td width="52" height="52" align="center" valign="middle" bgcolor="#ffffff" style="width:52px;height:52px;border-radius:12px;">
                      <img src="cid:${logo.cid}" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0;">
                    </td>
                    <td valign="middle" style="padding-left:12px;color:#ffffff;font-size:24px;line-height:30px;font-weight:700;">
                      Engi<span style="color:#ffc233;">Mate</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td bgcolor="#ffffff" style="padding:26px 24px;border:1px solid #e6ddf1;border-top:0;border-radius:0 0 14px 14px;color:#1b1030;">
                <h1 style="margin:0 0 18px;color:#1b1030;font-size:26px;line-height:34px;">${escapeHtml(subject)}</h1>
                <p dir="auto" style="margin:0 0 10px;font-size:16px;line-height:25px;overflow-wrap:anywhere;">${escapeHtml(greeting)}</p>
                <p style="margin:0 0 20px;font-size:16px;line-height:25px;">${escapeHtml(intro)}</p>
                ${codeBlock}
                ${actionBlock}
                <p style="margin:0 0 22px;padding:10px 12px;border-left:3px solid #ffb300;background-color:#f7f4fc;color:#5b5070;font-size:14px;line-height:22px;">${escapeHtml(note)}</p>
                <p style="margin:0;color:#5b5070;font-size:14px;line-height:22px;">The EngiMate team</p>
              </td>
            </tr>
          </table>
          <!--[if mso]></td></tr></table><![endif]-->
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html, attachments: [logo] };
}
