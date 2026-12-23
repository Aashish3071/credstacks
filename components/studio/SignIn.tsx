"use client";

import { useState } from "react";
import { sendLink } from "@/lib/studio/account";

export function SignIn() {
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  if (sent) {
    return (
      <section className="empty">
        <h1>Check your email</h1>
        <p>We sent a sign-in link to {sent}. Open it on this device. It can take a minute, and it may be in spam.</p>
        <button type="button" className="btn" onClick={() => setSent("")}>Use another email</button>
      </section>
    );
  }
  return (
    <section className="empty">
      <h1>Sign in to your studio</h1>
      <p>Enter your email and we’ll send you a link. No password needed. If you’re new, this makes your account.</p>
      <form className="signin" onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email")).trim();
        setBusy(true);
        setProblem("");
        try {
          await sendLink(email);
          setSent(email);
        } catch (err) {
          setProblem(err instanceof Error ? err.message : "That didn’t work. Please try again.");
        }
        setBusy(false);
      }}>
        <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
        <button className="btn blue" disabled={busy}>{busy ? "Sending…" : "Send link"}</button>
        {problem && <p role="alert">{problem}</p>}
      </form>
    </section>
  );
}
