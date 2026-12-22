"use client";

import { useEffect, useRef, useState } from "react";
import { businesses } from "@/lib/samples";
import { Ad } from "./Ad";

const SPEED = 42; // pixels a second
const COPIES = [0, 1, 2]; // enough to fill very wide screens while the row loops

export function AdSlider() {
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const push = useRef<(cards: number) => void>(() => {});
  const hold = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    hold.current = paused;
  }, [paused]);

  useEffect(() => {
    const box = view.current!;
    const row = track.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let at = 0;
    let glide = 0; // distance still to travel after an arrow press
    let over = false;
    let visible = false;
    let drag: { id: number; x: number; from: number } | null = null;
    let frame = 0;
    let last = 0;

    const loopWidth = () => row.scrollWidth / COPIES.length;
    const place = () => {
      const w = loopWidth();
      if (w) at = ((at % w) + w) % w;
      row.style.transform = `translate3d(${-at}px, 0, 0)`;
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!drag) {
        if (Math.abs(glide) > 0.5) {
          const step = glide * Math.min(1, dt * 7);
          at += step;
          glide -= step;
        } else if (!over && !hold.current && !still.matches) at += SPEED * dt;
        place();
      }
      frame = requestAnimationFrame(tick);
    };

    push.current = (cards) => {
      glide += cards * (row.children[1] as HTMLElement).offsetLeft - cards * (row.children[0] as HTMLElement).offsetLeft;
    };

    const enter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") over = true;
    };
    const leave = () => {
      over = false;
    };
    const down = (e: PointerEvent) => {
      if (e.button) return;
      drag = { id: e.pointerId, x: e.clientX, from: at };
      glide = 0;
      box.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      at = drag.from - (e.clientX - drag.x);
      place();
    };
    const up = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };
    box.addEventListener("pointerenter", enter);
    box.addEventListener("pointerleave", leave);
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);

    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === visible) return;
      visible = e.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    seen.observe(box);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      box.removeEventListener("pointerenter", enter);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <section className="slider" aria-label="Sample ads for six kinds of business">
      <div className="band">
        <h2>Made for every kind of business</h2>
        <div className="arrows">
          <button type="button" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
          <button type="button" className="arrow" aria-label="Previous ad" onClick={() => push.current(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" className="arrow" aria-label="Next ad" onClick={() => push.current(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
      <div className="view" ref={view}>
        <ul ref={track}>
          {COPIES.flatMap((copy) =>
            businesses.map((b) => (
              <li key={`${copy}-${b.id}`} aria-hidden={copy > 0 || undefined}>
                <Ad business={b} goal={0} size="4:5" />
                <span>{b.type}</span>
              </li>
            )),
          )}
        </ul>
      </div>
    </section>
  );
}
