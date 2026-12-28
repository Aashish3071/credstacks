"use client";

import { useState } from "react";
import { site } from "@/lib/site";
import { enter, type Person } from "@/lib/studio/account";
import { rememberSignedIn } from "./NavAccount";

// `mail` is whether the site can send emails, which a password reset needs.
export function AccountForm({ isNew = false, mail, onEnter = () => location.assign("/studio") }: { isNew?: boolean; mail: boolean; onEnter?: (p: Person) => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <div className="account">
      <h1>{isNew ? "Create your account" : "Log in"}</h1>
      <p>{isNew ? "Your brand, photos and ads are kept in your account, so you can open them on any device." : "Open your brand, photos and ads."}</p>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setBusy(true);
        setProblem("");
        try {
          const person = await enter(String(form.get("email")).trim(), String(form.get("password")), isNew);
          rememberSignedIn(true);
          onEnter(person);
        } catch (err) {
          setProblem(err instanceof Error ? err.message : "That didn’t work. Please try again.");
          setBusy(false);
        }
      }}>
        <label><span>Email</span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>
          <span>Password</span>
          <input name="password" type="password" minLength={isNew ? 8 : undefined} maxLength={128} autoComplete={isNew ? "new-password" : "current-password"} required />
          {isNew && <small>At least 8 characters.{!mail && " Password reset isn’t available yet, so keep it somewhere safe."}</small>}
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button className="btn main big" disabled={busy}>{busy ? "One moment…" : isNew ? "Create account" : "Log in"}</button>
      </form>
      {!isNew && mail && <p><a className="more" href="/forgot">Forgot your password?</a></p>}
      <p>{isNew ? "Already have an account?" : "New to Credstacks?"} <a className="more" href={isNew ? "/login" : "/signup"}>{isNew ? "Log in" : "Create an account"}</a></p>
      <p>Need help? Email <a className="more" href={`mailto:${site.email}`}>{site.email}</a>.</p>
      {isNew && <p className="fine">Read <a className="more" href="/privacy">what we keep and why</a>.</p>}
    </div>
  );
}
