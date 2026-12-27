"use client";

import { useState } from "react";
import { signOutOthers } from "@/lib/studio/account";
import { site } from "@/lib/site";
import { buys, CREDIT_MEANING, prices, recharges, rupees } from "@/lib/studio/credits";
import { useStudio } from "./Studio";

export function PlanPage() {
  const { left } = useStudio();
  const unlimited = (left?.credit ?? 0) >= 100_000;
  const can = buys(left?.credit ?? 0);
  return (
    <div className="narrow">
      <h1>Plan</h1>
      <p className="lead">Manual edits and local exports are free. AI ads use credits. {CREDIT_MEANING}</p>
      {left?.on && (
        <dl className="left">
          <div><dt>Credits left</dt><dd>{unlimited ? "No limit" : left.credit}</dd></div>
        </dl>
      )}
      {left?.on && !unlimited && <p className="lead">Enough for {can.images} images, or {can.productVideos} product {can.productVideos === 1 ? "video" : "videos"} of 15 seconds, or {can.ugc} UGC {can.ugc === 1 ? "video" : "videos"} of 30 seconds.</p>}
      <section>
        {left?.dailyRemaining !== undefined && <p>{left.dailyRemaining} credits left to use in the next 24 hours.</p>}
        <h2>What things cost</h2>
        <dl className="list">{prices.map((p) => <div key={p.what}><dt>{p.what}</dt><dd>{p.credits} {p.credits === 1 ? "credit" : "credits"}</dd></div>)}</dl>
        <p className="lead">You see the exact number before you make anything. If something fails, its credits come back. Changing words, colours or crop is free.</p>
        <h2>Recharge</h2>
        <p className="lead">When your plan’s credits run out, a recharge will let you carry on without changing plan. UGC videos need Growth or a bigger plan. Payments aren’t open yet.</p>
        <dl className="list">{recharges.map((r) => <div key={r.id}><dt>{r.name}</dt><dd>{rupees(r.rupees)}</dd></div>)}</dl>
        <a href="/studio/free-test">Test with your own clips for free →</a>
        <p className="lead">Need help? Email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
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
      <p className="lead">Need help? Email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </div>
  );
}
