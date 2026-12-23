"use client";

import { useState } from "react";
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
