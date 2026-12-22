import type { Business, Lang } from "@/lib/samples";

export type Size = "9:16" | "4:5" | "1:1";
export type Layout = "overlay" | "panel" | "frame";

const layouts: Layout[] = ["overlay", "panel", "frame"];

export function Ad({
  business: b,
  goal,
  lang = "en",
  size,
  moving = false,
  photoStyle,
}: {
  business: Business;
  goal: number;
  lang?: Lang;
  size: Size;
  moving?: boolean;
  photoStyle?: React.CSSProperties;
}) {
  const g = b.goals[goal];
  return (
    <div
      className={`ad ${layouts[goal]} f-${b.font}${moving ? " moving" : ""}`}
      data-size={size}
      lang={lang === "en" ? "en" : lang === "hi" ? "hi" : "hi-Latn"}
      style={{ "--c": b.color, "--on": b.onColor, "--focus": b.focus } as React.CSSProperties}
    >
      <div className="pic">
        <img src={b.photo} alt={b.alt} width={572} height={676} style={photoStyle} />
      </div>
      <div className="msg">
        <span className="who">{b.name}</span>
        <strong>{g.headline[lang]}</strong>
        <span className="row">
          <span>{g.detail}</span>
          <span className="act">{lang === "hi" ? g.cta.hi : g.cta.en}</span>
        </span>
      </div>
    </div>
  );
}
