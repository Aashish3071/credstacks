import type { CSSProperties, ReactNode } from "react";
import type { Business } from "@/lib/samples";

// The homepage picture: one business's words set large in the three ad sizes, in its own lettering and colours.
// It is plain HTML and CSS, so it is as sharp and light on a phone as on a big screen.
export function Posters({ business: b }: { business: Business }) {
  const [light, mid, strong] = b.ramp;
  const [first, second, third] = b.goals;
  const poster = (size: string, ground: string, ink: string, inside: ReactNode) => (
    <div className={`poster f-${b.font}`} data-size={size} style={{ "--g": ground, "--i": ink } as CSSProperties}>
      <div key={b.id}>{inside}</div>
    </div>
  );
  return (
    <div className="posters" role="img" aria-label={`Example for ${b.type}: “${first.headline.en}”, by ${b.name}, a made-up business.`}>
      {poster("9:16", mid, b.color, <>
        <i style={{ background: light }} /><i style={{ background: strong }} /><i style={{ background: b.color }} />
        <strong>{first.headline.en}</strong>
        <span>{b.name}</span>
      </>)}
      {poster("4:5", light, b.color, <><strong lang="hi">{second.headline.hi}</strong><span lang="hi">{second.cta.hi}</span></>)}
      {poster("1:1", strong, b.onColor, <strong>{third.detail}</strong>)}
    </div>
  );
}
