"use client";

import { useState } from "react";
import { useStudio } from "./Studio";

export function PlanPage() {
  const { left } = useStudio();
  return (
    <div className="narrow">
      <h1>Plan</h1>
      <p className="lead">You’re on the free plan. Ads made from your own photos are free, as many as you like.</p>
      {left?.on && (
        <dl className="left">
          <div><dt>AI images left</dt><dd>{left.image >= 100_000 ? "No limit" : left.image}</dd></div>
          <div><dt>AI clips left</dt><dd>{left.clip >= 100_000 ? "No limit" : left.clip}</dd></div>
        </dl>
      )}
      <section>
        <h2>AI pictures and clips</h2>
        <p className="lead">{left?.on ? "AI pictures and clips come out of the amounts above. Before you make one, the studio shows what it uses." : "AI pictures and clips aren’t switched on yet. Everything made from your own photos works now."}</p>
      </section>
    </div>
  );
}

export function AccountPage({ email, onLeave }: { email?: string; onLeave: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="narrow">
      <h1>Account</h1>
      {email ? (
        <>
          <p className="lead">You’re logged in as <b>{email}</b>. Your brand, photos and ads open on any device you log in on.</p>
          <div className="line"><button type="button" className="btn" disabled={busy} onClick={() => { setBusy(true); onLeave().finally(() => setBusy(false)); }}>{busy ? "Logging out…" : "Log out"}</button><a className="link" href="/">Go to the website</a></div>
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
