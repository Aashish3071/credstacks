"use client";

import { useState, type ReactNode } from "react";
import { askForReset, setPassword } from "@/lib/studio/account";

function Form({ button, act, children }: { button: string; act: (form: FormData) => Promise<void>; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      setBusy(true);
      setProblem("");
      try {
        await act(form);
      } catch (err) {
        setProblem(err instanceof Error ? err.message : "That didn’t work. Please try again.");
        setBusy(false);
      }
    }}>
      {children}
      {problem && <p role="alert">{problem}</p>}
      <button className="btn main big" disabled={busy}>{busy ? "One moment…" : button}</button>
    </form>
  );
}

export function ForgotForm() {
  const [sent, setSent] = useState("");
  if (sent) {
    return (
      <div className="account" role="status">
        <h1>Check your email</h1>
        <p>If {sent} has an account, a link to set a new password is on its way. It works for one hour. Look in spam if you can’t see it.</p>
        <p><a className="more" href="/login">Back to log in</a></p>
      </div>
    );
  }
  return (
    <div className="account">
      <h1>Reset your password</h1>
      <p>Enter the email you signed up with, and we’ll send you a link to set a new one.</p>
      <Form button="Send the link" act={async (form) => {
        const email = String(form.get("email")).trim();
        await askForReset(email);
        setSent(email);
      }}>
        <label><span>Email</span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      </Form>
      <p><a className="more" href="/login">Back to log in</a></p>
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="account" role="status">
        <h1>Your new password is set</h1>
        <p>You’ve been logged out on every device. Log in with your new password.</p>
        <a className="btn main big" href="/login">Log in</a>
      </div>
    );
  }
  return (
    <div className="account">
      <h1>Set a new password</h1>
      <Form button="Save password" act={async (form) => {
        await setPassword(token, String(form.get("password")));
        setDone(true);
      }}>
        <label>
          <span>New password</span>
          <input name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
          <small>At least 8 characters.</small>
        </label>
      </Form>
      <p><a className="more" href="/forgot">Send a new link</a></p>
    </div>
  );
}
