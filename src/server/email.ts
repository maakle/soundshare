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

function layout(content: string) {
  return `<div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1a2127;max-width:440px;padding:24px">${content}<p style="color:#4e5c67;font-size:14px">If you didn't try to sign in to Soundshare, you can ignore this email.</p></div>`;
}

export function sendCodeEmail(to: string, code: string) {
  return send({
    to,
    subject: `${code} is your Soundshare code`,
    text: `Your sign-in code is ${code}. It works for 10 minutes.`,
    html: layout(
      `<p>Your sign-in code:</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:16px 0">${code}</p><p>It works for 10 minutes.</p>`,
    ),
  });
}

export function sendLinkEmail(to: string, url: string) {
  const href = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return send({
    to,
    subject: "Your Soundshare sign-in link",
    text: `Sign in to Soundshare: ${url}\n\nThe link works once, for 10 minutes.`,
    html: layout(
      `<p><a href="${href}" style="display:inline-block;background:#c6302b;color:#fff;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:4px">Sign in to Soundshare</a></p><p>The link works once, for 10 minutes.</p>`,
    ),
  });
}
