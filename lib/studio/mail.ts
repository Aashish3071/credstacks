// The emails accounts need: confirming an address and resetting a password. Sent through Resend. Server only.
import { site } from "@/lib/site";

// Without both, accounts still work, but nothing asks people to confirm their email and passwords can't be reset.
export const mailOn = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export async function sendMail(to: string, mail: { subject: string; line: string; button: string; url: string; note: string }) {
  const { subject, line, button, url, note } = mail;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to,
      reply_to: site.email,
      subject,
      text: `${line}\n\n${button}: ${url}\n\n${note}\n\n${site.name}\n${site.url}`,
      html: `<div style="font:16px/1.5 Arial,sans-serif;color:#1d1a17;max-width:480px">
<p>${escape(line)}</p>
<p><a href="${escape(url)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#1d1a17;color:#ffffff;text-decoration:none;font-weight:bold">${escape(button)}</a></p>
<p style="color:#5f5a54">${escape(note)}</p>
<p style="color:#5f5a54">${escape(site.name)}<br>${escape(site.url)}</p>
</div>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  // The address and the link stay out of the logs.
  if (!res.ok) throw new Error(`email service answered ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
}
