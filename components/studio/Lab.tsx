"use client";

import { useEffect, useRef, useState } from "react";
import { businesses } from "@/lib/samples";
import { heightOf, layouts, newDoc, readFacts, sizes, type Doc, type Layout, type Size } from "@/lib/studio/doc";
import { draw, loadFonts, type Picture } from "@/lib/studio/draw";
import { chooseLayouts } from "@/lib/studio/choose";
import { lookAt, type Look } from "@/lib/studio/look";
import type { GoalId } from "@/lib/studio/recipes";

const goalIds: GoalId[] = ["intro", "offer", "new"];
// The sale examples get a was-and-now price, to show the offer parts.
const detailFor = (detail: string, n: number) => (n === 1 && /^₹/.test(detail) ? `Was ₹3,499, now ${detail}` : detail);

async function open(src: string): Promise<Picture> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return { source: img, w: img.naturalWidth, h: img.naturalHeight };
}

function Shot({ doc, size, pic, onWarn }: { doc: Doc; size: Size; pic: Picture | null; onWarn: (w: string[]) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let old = false;
    loadFonts().then(() => {
      const c = ref.current;
      if (old || !c) return;
      const w = 360;
      c.width = w;
      c.height = Math.round((w * heightOf(size)) / 100);
      onWarn(draw(c.getContext("2d")!, w, doc, size, { media: pic, logo: null }).warnings);
    });
    return () => {
      old = true;
    };
  }, [doc, size, pic, onWarn]);
  return <canvas ref={ref} style={{ width: 180, aspectRatio: `100 / ${heightOf(size)}`, display: "block", borderRadius: 4 }} />;
}

function Row({ layout, base, pic }: { layout: Layout; base: Doc; pic: Picture | null }) {
  const [warn, setWarn] = useState<Record<string, string[]>>({});
  const doc = { ...base, layout };
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 28 }}>
      <div style={{ width: 120, fontWeight: 600 }}>{layouts.find((l) => l.id === layout)!.label}</div>
      {sizes.map((s) => (
        <figure key={s.id} style={{ margin: 0 }}>
          <Shot doc={doc} size={s.id} pic={pic} onWarn={(w) => setWarn((was) => (String(was[s.id]) === String(w) ? was : { ...was, [s.id]: w }))} />
          <figcaption style={{ fontSize: 12, color: "#b00", maxWidth: 180 }}>{(warn[s.id] ?? []).join(" ")}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function Lab() {
  const [biz, setBiz] = useState(0);
  const [goal, setGoal] = useState(0);
  const [pic, setPic] = useState<Picture | null>(null);
  const [look, setLook] = useState<Look | null>(null);
  const b = businesses[biz];
  useEffect(() => {
    open(b.photo).then((p) => {
      setPic(p);
      setLook(lookAt(p.source, p.w, p.h));
    });
  }, [b.photo]);
  const g = b.goals[goal];
  const detail = detailFor(g.detail, goal);
  const base = newDoc({
    layout: "overlay", font: b.font, main: b.color, on: b.onColor, logo: null, media: { blob: "", kind: "image" },
    name: b.name, headline: g.headline.en, detail, cta: g.cta.en, focus: look?.focus,
  });
  const facts = readFacts(detail);
  const picks = chooseLayouts(goalIds[goal], { price: !!facts.price, badge: !!facts.badge }, look, 3);
  return (
    <main style={{ padding: 24, background: "#e9e6e1", minHeight: "100vh", font: "15px system-ui" }}>
      <h1 style={{ margin: "0 0 12px" }}>Design lab</h1>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        {businesses.map((x, i) => <button key={x.id} aria-pressed={i === biz} onClick={() => setBiz(i)}>{x.name}</button>)}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {b.goals.map((x, i) => <button key={x.label} aria-pressed={i === goal} onClick={() => setGoal(i)}>{x.label}</button>)}
      </div>
      <p style={{ margin: "0 0 20px" }}>
        Pack picks: <b>{picks.map((p) => layouts.find((l) => l.id === p)!.label).join(", ")}</b>
        {look && <> · busy {look.busy.toFixed(2)} · subject {Object.values(look.focus).map((v) => Math.round(v)).join(", ")} · <span style={{ background: look.deep, color: "#fff", padding: "0 6px" }}>{look.deep}</span></>}
      </p>
      {layouts.map((l) => <Row key={l.id} layout={l.id} base={base} pic={pic} />)}
    </main>
  );
}
