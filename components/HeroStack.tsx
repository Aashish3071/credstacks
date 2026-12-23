"use client";

import { useEffect, useState } from "react";
import { businesses } from "@/lib/samples";

const ads = [businesses[0], businesses[5], businesses[1]];

export function HeroStack({ compact = false }: { compact?: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (compact) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, [compact]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % ads.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <div className={compact ? "reel compact" : "reel"}>
      <div className="prints" aria-hidden="true">
        {ads.map((ad, i) => (
          <div className="print" key={ad.id} data-brand={ad.id} data-slot={(i - index + ads.length) % ads.length}>
            <img src={ad.photo} alt="" fetchPriority={i === 0 && !compact ? "high" : "auto"} style={{objectPosition: ad.focus}} />
            <span>{ad.name}</span>
            <strong>{ad.goals[0].headline.en}</strong>
            <b>{ad.goals[0].cta.en} ↗</b>
          </div>
        ))}
      </div>
      {!compact && (
        <div className="transport" role="group" aria-label="Sample ads">
          <button type="button" aria-label={playing ? "Pause sample ads" : "Play sample ads"} onClick={() => setPlaying(!playing)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={playing ? "M3 2h3.5v12H3zM9.5 2H13v12H9.5z" : "M3 1l11 7-11 7z"} />
            </svg>
          </button>
          {ads.map((ad, i) => (
            <button key={ad.id} type="button" aria-label={ad.name} aria-pressed={index === i}
              onClick={() => { setPlaying(false); setIndex(i); }}><i /></button>
          ))}
        </div>
      )}
    </div>
  );
}
