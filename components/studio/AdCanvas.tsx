"use client";

import { useEffect, useRef, useState } from "react";
import { heightOf, type Doc, type Size } from "@/lib/studio/doc";
import { draw, loadFonts } from "@/lib/studio/draw";
import { stillAssets } from "@/lib/studio/media";

// A still picture of an ad, sharp at whatever size it is shown. Leave the label empty where nearby text already names the ad.
export function AdCanvas({ doc, size, label }: { doc: Doc; size: Size; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const seen = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    seen.observe(ref.current!);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (!width) return;
    let old = false;
    Promise.all([stillAssets(doc), loadFonts()]).then(([assets]) => {
      const c = ref.current;
      if (old || !c) return;
      const w = width * Math.min(2, devicePixelRatio || 1);
      c.width = w;
      c.height = Math.round((w * heightOf(size)) / 100);
      draw(c.getContext("2d")!, w, doc, size, assets);
    });
    return () => {
      old = true;
    };
  }, [doc, size, width]);
  return <canvas ref={ref} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} style={{ aspectRatio: `100 / ${heightOf(size)}` }} />;
}
