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

export function KeysPage() {
  return (
    <div className="narrow">
      <h1>AI keys</h1>
      <p className="lead">Connect your own key to make new pictures and clips with AI. Ads from your own photos work without one.</p>
      {serviceIds.map((id) => <Service key={id} id={id} />)}
      <p className="fine">Your key is kept in a protected cookie in this browser for 30 days. Page scripts can’t read it. It goes only to our server and to the service it belongs to. Don’t connect a key on a shared computer.</p>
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
      <h2>{s.name} {keys[id] && <span>Connected</span>}</h2>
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
