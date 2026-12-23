"use client";

import { useRef } from "react";
import { businesses, type BusinessId } from "@/lib/samples";

// The gallery drives the demo, keeping a single business selected across formats.
export function AdSlider({ value, onPick }: { value: BusinessId; onPick: (id: BusinessId) => void }) {
  const start = useRef<number | null>(null);
  const index = businesses.findIndex(b => b.id === value);
  function move(step: number) {
    onPick(businesses[(index + step + businesses.length) % businesses.length].id);
  }
  return (
    <div className="gallery" role="group" aria-label="Sample businesses"
      onTouchStart={e => { start.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (start.current === null) return;
        const dx = e.changedTouches[0].clientX - start.current;
        if (Math.abs(dx) > 48) move(dx < 0 ? 1 : -1);
        start.current = null;
      }}>
      <button type="button" aria-label="Previous ad" onClick={() => move(-1)}>←</button>
      <span aria-live="polite">{businesses[index].name}</span>
      <button type="button" aria-label="Next ad" onClick={() => move(1)}>→</button>
    </div>
  );
}
