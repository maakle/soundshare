import "server-only";
import { Resend } from "resend";

type Email = { to: string; subject: string; text: string; html: string };

async function send(email: Email) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // Never print sign-in secrets into hosted logs.
    if (process.env.VERCEL) throw new Error("RESEND_API_KEY is not set");
    console.log(`\n[email] to ${email.to}\n${email.subject}\n${email.text}\n`);
    return;
  }

  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not set");
  const { error } = await new Resend(apiKey).emails.send({ from, ...email });
  if (error) throw new Error(`Could not send email: ${error.message}`);
}

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The icon's bars as [indent, width, colour], drawn in HTML because many inboxes block images. */
const LOGO_BARS = [
  [3, 17, "#191919"],
  [0, 8, "#191919"],
  [2, 16, "#ff8a73"],
  [12, 8, "#191919"],
  [0, 17, "#191919"],
] as const;

const logo = LOGO_BARS.map(
  ([indent, width, color]) =>
    `<div style="width:${width}px;height:3px;margin:0 0 2px ${indent}px;border-radius:2px;background:${color};font-size:0;line-height:0"></div>`,
).join("");

/** Tables and inline styles, because email clients support little else. */
function layout({
  to,
  preview,
  title,
  content,
}: {
  to: string;
  /** Shown after the subject in the inbox. */
  preview: string;
  title: string;
  content: string;
}) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f3">
<div style="display:none;max-height:0;overflow:hidden">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f3">
<tr><td align="center" style="padding:32px 16px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#191919">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;text-align:left">
<tr><td style="padding:32px;background:#ffffff;border:1px solid #e4e4e2;border-radius:16px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:20px;padding:2px 8px 0 0">${logo}</td>
<td style="font-size:18px;font-weight:700;color:#191919">soundshare</td>
</tr></table>
<h1 style="margin:28px 0 8px;font-size:20px;line-height:1.3;font-weight:700;color:#191919">${title}</h1>
${content}
</td></tr>
<tr><td style="padding:20px 32px;font-size:13px;color:#666664">Sent to ${escapeHtml(to)} because someone asked to sign in with this address. If that wasn't you, you can ignore this email.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function sendCodeEmail(to: string, code: string) {
  return send({
    to,
    subject: `${code} is your Soundshare code`,
    text: `Your sign-in code is ${code}. It works for 10 minutes.`,
    html: layout({
      to,
      preview: "It works for 10 minutes.",
      title: "Your sign-in code",
      content: `<p style="margin:0;color:#555553">Enter it on the page where you asked for it. It works for 10 minutes.</p>
<p style="margin:24px 0 0;padding:14px 0;background:#f4f4f3;border-radius:12px;text-align:center;font-size:28px;line-height:1.3;font-weight:700;letter-spacing:6px;color:#191919">${code}</p>`,
    }),
  });
}

export function sendLinkEmail(to: string, url: string) {
  return send({
    to,
    subject: "Your Soundshare sign-in link",
    text: `Sign in to Soundshare: ${url}\n\nThe link works once, for 10 minutes.`,
    html: layout({
      to,
      preview: "The link works once, for 10 minutes.",
      title: "Sign in to Soundshare",
      content: `<p style="margin:0;color:#555553">The link works once, for 10 minutes.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr>
<td style="background:#191919;border-radius:20px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:9px 20px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none">Sign in</a></td>
</tr></table>
<p style="margin:0;font-size:13px;color:#666664">The button opens ${escapeHtml(new URL(url).host)}.</p>`,
    }),
  });
}
