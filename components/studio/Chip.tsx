"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

// A small button that shows the current choice and opens its options: a panel beside it, or a sheet on a phone.
export function Chip({ label, value, face, children }: { label: string; value: string; face?: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const panel = box.current!.querySelector<HTMLElement>("[role=dialog]")!;
    (panel.querySelector<HTMLElement>("input:checked, [aria-pressed=true]") ?? panel.querySelector<HTMLElement>("input, button"))?.focus();
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  return (
    <div className="chip" ref={box} onKeyDown={(e) => {
      if (!open || (e.key !== "Escape" && !(e.key === "Enter" && (e.target as HTMLElement).matches("input")))) return;
      e.preventDefault();
      close();
    }}>
      <button ref={button} type="button" className={face ? "well" : "chip-button"} aria-label={`${label}: ${value}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {face ?? <>{value}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg></>}
      </button>
      {open && (
        // It takes focus itself, so pressing on plain text inside doesn't send focus outside and close it.
        <div className="drop" id={id} role="dialog" aria-label={label} tabIndex={-1}>
          <div className="drop-head"><b>{label}</b><button type="button" className="link" onClick={close}>Done</button></div>
          {children(close)}
        </div>
      )}
    </div>
  );
}

export type Option<T extends string> = { id: T; label: string; about?: string };

// One choice from a list. Arrow keys move through it. Tapping an option also closes the panel, if `close` is given.
export function Options<T extends string>({ legend, list, value, set, close, row }: { legend: string; list: Option<T>[]; value: T | null; set: (v: T) => void; close?: () => void; row?: boolean }) {
  const name = useId();
  const tapped = useRef(false);
  return (
    <fieldset className={row ? "options across" : "options"}>
      <legend className={close ? "unseen" : undefined}>{legend}</legend>
      {list.map((o) => (
        <label key={o.id} onPointerDown={() => (tapped.current = true)}>
          <input type="radio" name={name} checked={o.id === value} onKeyDown={() => (tapped.current = false)} onChange={() => set(o.id)} onClick={() => tapped.current && close?.()} />
          <span><b>{o.label}</b>{o.about && <small>{o.about}</small>}</span>
        </label>
      ))}
    </fieldset>
  );
}
