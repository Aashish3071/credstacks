"use client";

import { useState } from "react";
import { getKeys, removeKey, saveKey } from "@/lib/studio/api";
import type { ProviderId } from "@/lib/studio/providers";
import { useStudio } from "./Studio";

// Rough prices, checked December 2026 at about ₹92 to the dollar. The service's own bill is what counts.
export const services: Record<ProviderId, { name: string; image: string; video: string; makes: string; get: string }> = {
  freemodel: { name: "FreeModel", image: "₹0.20", video: "₹24", makes: "Pictures with Sunburst 2.5 and 8-second clips with Veo 3.1", get: "https://freemodel.in" },
  fal: { name: "fal.ai", image: "₹4", video: "₹37", makes: "Pictures with Nano Banana 2.1 and 5-second clips with MiniMax H3 Max", get: "https://fal.ai/dashboard/keys" },
};
export const serviceIds = Object.keys(services) as ProviderId[];

export function PlanPage() {
  const { left } = useStudio();
  return (
    <div className="narrow">
      <h1>Plan</h1>
      <p className="lead">You’re on the free plan. Ads made from your own photos are free, as many as you like.</p>
      {left?.on && (
        <dl className="left">
          <div><dt>AI images left</dt><dd>{left.image}</dd></div>
          <div><dt>AI clips left</dt><dd>{left.clip}</dd></div>
        </dl>
      )}
      <section>
        <h2>AI pictures and clips</h2>
        <p className="lead">Connect your own key and the AI service charges you directly. You add it once.</p>
        {serviceIds.map((id) => <Service key={id} id={id} />)}
        <p className="fine">Your key is kept in a protected cookie in this browser for 30 days. Page scripts can’t read it. It goes only to our server and to the service it belongs to. Don’t connect a key on a shared computer.</p>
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
          <p className="fine">Logging out also removes any AI key from this browser.</p>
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

function Service({ id }: { id: ProviderId }) {
  const { keys, setKeys, say } = useStudio();
  const s = services[id];
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function act(job: () => Promise<unknown>, done: string) {
    setBusy(true);
    setProblem("");
    try {
      await job();
      setKeys(await getKeys());
      say(done);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That didn't work. Please try again.");
    }
    setBusy(false);
  }

  return (
    <section className="service">
      <h3>{s.name} {keys[id] && <span>Connected</span>}</h3>
      <p>{s.makes}. About {s.image} a picture and {s.video} a clip, paid from your {s.name} balance.</p>
      {keys[id] ? (
        <button type="button" className="btn" disabled={busy} onClick={() => act(() => removeKey(id), `${s.name} is disconnected.`)}>Disconnect</button>
      ) : (
        <form onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const key = String(new FormData(f).get("key")).trim();
          if (key) act(() => saveKey(id, key).then(() => f.reset()), id === "fal" ? "fal.ai is saved. The first ad you make will show whether the key works." : `${s.name} accepted the key.`);
        }}>
          <label className="field">
            <span>{s.name} key</span>
            <input name="key" type="password" autoComplete="off" spellCheck={false} required />
          </label>
          <button className="btn main" disabled={busy}>{busy ? "Checking…" : "Connect"}</button>
        </form>
      )}
      {problem && <p role="alert">{problem}</p>}
      {!keys[id] && <a className="link" href={s.get} target="_blank" rel="noreferrer">Get a key from {s.name}</a>}
    </section>
  );
}
