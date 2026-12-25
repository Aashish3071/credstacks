"use client";

import { useState } from "react";
import { signOutOthers } from "@/lib/studio/account";
import { useStudio } from "./Studio";

export function PlanPage() {
  const { left } = useStudio();
  return (
    <div className="narrow">
      <h1>Plan</h1>
      <p className="lead">Manual edits and local exports are free. AI generation uses the allowance shown here.</p>
      {left?.on && (
        <dl className="left">
          <div><dt>AI images left</dt><dd>{left.image >= 100_000 ? "No limit" : left.image}</dd></div>
          <div><dt>AI clips left</dt><dd>{left.clip >= 100_000 ? "No limit" : left.clip}</dd></div>
        </dl>
      )}
      <section>
        {left?.dailyRemaining !== undefined && <p>{left.dailyRemaining} clip attempts left in the rolling 24-hour window.</p>}
        <h2>What a render uses</h2>
        <p className="lead">A new four-shot UGC plan uses three clip credits. The product close-up uses your original photo. A replacement costs one clip credit.</p>
        <a href="/studio/free-test">Test with your own clips for free →</a>
        <h2>AI pictures and clips</h2>
        <p className="lead">{left?.on ? "AI pictures and clips come out of the amounts above. Before you make one, the studio shows what it uses." : "AI pictures and clips aren’t switched on yet. Everything made from your own photos works now."}</p>
      </section>
    </div>
  );
}

export function AccountPage({ email, onLeave, onErase }: { email?: string; onLeave: () => Promise<void>; onErase: (password: string) => Promise<void> }) {
  const { say } = useStudio();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <div className="narrow">
      <h1>Account</h1>
      {email ? (
        <>
          <p className="lead">You’re logged in as <b>{email}</b>. Your brand, photos and ads open on any device you log in on.</p>
          <div className="line"><button type="button" className="btn" disabled={busy} onClick={() => { setBusy(true); onLeave().finally(() => setBusy(false)); }}>{busy ? "Logging out…" : "Log out"}</button><a className="link" href="/">Go to the website</a></div>
          <section>
            <h2>Other devices</h2>
            <p className="lead">If you used a shared or lost device, log it out from here. You stay logged in on this one.</p>
            <button type="button" className="btn" disabled={busy} onClick={() => {
              setBusy(true);
              signOutOthers().then(() => say("Every other device is logged out."), (err) => say(err.message)).finally(() => setBusy(false));
            }}>Log out other devices</button>
          </section>
          <section>
            <h2>Delete account</h2>
            <p className="lead">This deletes your brand, photos, ads and anything left on your plan. It can’t be undone, so download what you want to keep first.</p>
            {asking ? (
              <form className="erase" onSubmit={(e) => {
                e.preventDefault();
                const password = String(new FormData(e.currentTarget).get("password"));
                setBusy(true);
                setProblem("");
                onErase(password).catch((err) => {
                  setProblem(err.message);
                  setBusy(false);
                });
              }}>
                <label className="field"><span>Your password</span><input name="password" type="password" autoComplete="current-password" maxLength={128} required autoFocus /></label>
                {problem && <p role="alert">{problem}</p>}
                <div className="line">
                  <button className="btn danger" disabled={busy}>{busy ? "Deleting…" : "Delete my account for good"}</button>
                  <button type="button" className="link" disabled={busy} onClick={() => { setAsking(false); setProblem(""); }}>Keep my account</button>
                </div>
              </form>
            ) : <button type="button" className="btn" onClick={() => setAsking(true)}>Delete my account</button>}
          </section>
        </>
      ) : (
        <>
          <p className="lead">You’re using the studio without an account, so your ads are kept in this browser only.</p>
          <div className="line"><a className="link" href="/">Go to the website</a></div>
        </>
      )}
    </div>
  );
}
