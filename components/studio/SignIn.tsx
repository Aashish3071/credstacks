"use client";

import { useState } from "react";
import { enter, type Person } from "@/lib/studio/account";

export function SignIn({ onEnter }: { onEnter: (p: Person) => void }) {
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <section className="empty">
      <h1>{isNew ? "Create your account" : "Sign in to your studio"}</h1>
      <p>{isNew ? "Your brand, photos and ads are saved to your account, so you can open them on any device." : "Open your brand, photos and ads on any device."}</p>
      <form className="signin" onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setBusy(true);
        setProblem("");
        try {
          onEnter(await enter(String(form.get("email")).trim(), String(form.get("password")), isNew));
        } catch (err) {
          setProblem(err instanceof Error ? err.message : "That didn’t work. Please try again.");
          setBusy(false);
        }
      }}>
        <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" minLength={isNew ? 8 : undefined} maxLength={128} autoComplete={isNew ? "new-password" : "current-password"} required />
          {isNew && <small>At least 8 characters. Password reset isn’t available yet, so keep it somewhere safe.</small>}
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button className="btn blue" disabled={busy}>{busy ? "One moment…" : isNew ? "Create account" : "Sign in"}</button>
      </form>
      <button type="button" className="link" onClick={() => { setIsNew(!isNew); setProblem(""); }}>{isNew ? "I already have an account" : "Create an account"}</button>
    </section>
  );
}
