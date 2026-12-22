"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as Press } from "react";
import { businesses, type Business } from "@/lib/samples";
import { Ad } from "./Ad";

const spa = businesses.find((b) => b.id === "spa")!;
const start = spa.goals[0];

type TextPart = "name" | "headline" | "detail" | "cta";
type Part = TextPart | "photo";

type Doc = {
  text: Record<TextPart, string>;
  move: Record<TextPart, { x: number; y: number }>;
  scale: Record<TextPart, number>;
  colors: number;
  photo: string;
  focus: { x: number; y: number };
  zoom: number;
};

const colorSets = [
  { label: "Forest", c: spa.color, on: spa.onColor },
  { label: "Plum", c: "#43233a", on: "#fbeef5" },
  { label: "Navy", c: "#14233d", on: "#ffffff" },
  { label: "Linen", c: "#efe6d6", on: "#2f3d2a" },
];

const partNames: Record<Part, string> = {
  name: "Business name",
  headline: "Headline",
  detail: "Details",
  cta: "Button",
  photo: "Photo",
};

const baseSize: Record<TextPart, number> = { name: 4.3, headline: 12.2, detail: 4.3, cta: 4.3 };
const maxLength: Record<TextPart, number> = { name: 30, headline: 60, detail: 28, cta: 22 };

const zero = { x: 0, y: 0 };
const initial: Doc = {
  text: { name: spa.name, headline: start.headline.en, detail: start.detail, cta: start.cta.en },
  move: { name: zero, headline: zero, detail: zero, cta: zero },
  scale: { name: 1, headline: 1, detail: 1, cta: 1 },
  colors: 0,
  photo: spa.photo,
  focus: { x: 50, y: 55 },
  zoom: 1,
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function TextBox({
  part,
  doc,
  selected,
  onSelect,
  onType,
  onDrag,
  onNudge,
}: {
  part: TextPart;
  doc: Doc;
  selected: boolean;
  onSelect: () => void;
  onType: (value: string) => void;
  onDrag: (e: Press, onClick?: () => void) => void;
  onNudge: (x: number, y: number) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const value = doc.text[part];

  // The browser owns the text while someone types. Write to it only when undo or reset changes it.
  useLayoutEffect(() => {
    if (ref.current && ref.current.textContent !== value) ref.current.textContent = value;
  }, [value]);

  const { x, y } = doc.move[part];
  return (
    <span
      className={`box b-${part}${selected ? " sel" : ""}`}
      style={{ transform: `translate(${x}cqw, ${y}cqw)`, fontSize: `${baseSize[part] * doc.scale[part]}cqw` }}
      onPointerDown={(e) => {
        // With a mouse, an unselected box can be dragged straight away. A plain click starts editing.
        if (selected || e.pointerType !== "mouse") return;
        e.preventDefault();
        onDrag(e, () => {
          onSelect();
          ref.current?.focus();
        });
      }}
    >
      <span
        ref={ref}
        className="txt"
        role="textbox"
        tabIndex={0}
        aria-label={partNames[part]}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        spellCheck={false}
        onFocus={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "Escape") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        onInput={(e) => {
          const el = e.currentTarget;
          const next = (el.textContent ?? "").replace(/\s*\n\s*/g, " ");
          if (next.length > maxLength[part]) {
            el.textContent = value;
            const sel = getSelection();
            sel?.selectAllChildren(el);
            sel?.collapseToEnd();
            return;
          }
          onType(next);
        }}
      />
      {selected && (
        <button
          type="button"
          className="grip"
          aria-label={`Move ${partNames[part].toLowerCase()}. Drag, or use the arrow keys.`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDrag(e);
          }}
          onKeyDown={(e) => {
            const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (!step) return;
            e.preventDefault();
            onNudge(step[0], step[1]);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
          </svg>
        </button>
      )}
    </span>
  );
}

export function AdEditor() {
  const [doc, setDoc] = useState<Doc>(initial);
  const [past, setPast] = useState<Doc[]>([]);
  const [part, setPart] = useState<Part | null>("headline");
  const [problem, setProblem] = useState("");
  const latest = useRef(doc);
  const typing = useRef<TextPart | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const ad = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);

  latest.current = doc;

  // Save the state before a change, so one undo reverses one action.
  const remember = () => {
    const before = latest.current;
    setPast((p) => [...p.slice(-29), before]);
  };
  const change = (patch: Partial<Doc>) => {
    typing.current = null;
    remember();
    setDoc((d) => ({ ...d, ...patch }));
  };
  const select = (next: Part | null) => {
    typing.current = null;
    setPart(next);
  };

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setPart(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  // Follows the pointer until release. Under 4px counts as a click.
  function track(e: Press, onMove: (dx: number, dy: number, box: DOMRect) => void, onClick?: () => void) {
    const box = ad.current!.getBoundingClientRect();
    const { clientX, clientY, pointerId } = e;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - clientX;
      const dy = ev.clientY - clientY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        typing.current = null;
        remember();
      }
      onMove(dx, dy, box);
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (!moved && ev.type === "pointerup") onClick?.();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  function dragText(id: TextPart, e: Press, onClick?: () => void) {
    const from = latest.current.move[id];
    track(
      e,
      (dx, dy, box) => {
        setPart(id);
        const x = clamp(from.x + (dx / box.width) * 100, -90, 90);
        const y = clamp(from.y + (dy / box.width) * 100, -115, 30);
        setDoc((d) => ({ ...d, move: { ...d.move, [id]: { x, y } } }));
      },
      onClick,
    );
  }

  function dragPhoto(e: Press) {
    if (part !== "photo") {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      select("photo");
      return;
    }
    e.preventDefault();
    const from = latest.current.focus;
    track(e, (dx, dy, box) => {
      const focus = {
        x: clamp(from.x - (dx / box.width) * 120, 0, 100),
        y: clamp(from.y - (dy / box.height) * 120, 0, 100),
      };
      setDoc((d) => ({ ...d, focus }));
    });
  }

  async function swapPhoto(f: File | undefined) {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const test = new Image();
    test.src = url;
    try {
      await test.decode();
    } catch {
      URL.revokeObjectURL(url);
      setProblem("That file didn't open as a photo. Try a JPG or PNG.");
      return;
    }
    setProblem("");
    change({ photo: url, focus: { x: 50, y: 50 }, zoom: 1 });
  }

  const box = (id: TextPart) => (
    <TextBox
      part={id}
      doc={doc}
      selected={part === id}
      onSelect={() => part !== id && select(id)}
      onType={(value) => {
        if (typing.current !== id) remember();
        typing.current = id;
        setDoc((d) => ({ ...d, text: { ...d.text, [id]: value } }));
      }}
      onDrag={(e, onClick) => dragText(id, e, onClick)}
      onNudge={(x, y) => {
        const at = doc.move[id];
        change({ move: { ...doc.move, [id]: { x: clamp(at.x + x, -90, 90), y: clamp(at.y + y, -115, 30) } } });
      }}
    />
  );

  const colors = colorSets[doc.colors];
  const photoStyle: CSSProperties = {
    objectPosition: `${doc.focus.x}% ${doc.focus.y}%`,
    transform: `scale(${doc.zoom})`,
    transformOrigin: `${doc.focus.x}% ${doc.focus.y}%`,
  };
  const words = (s: string) => ({ en: s, hinglish: s, hi: s });
  const edited: Business = {
    ...spa,
    name: doc.text.name,
    photo: doc.photo,
    alt: "",
    color: colors.c,
    onColor: colors.on,
    goals: [
      { ...start, headline: words(doc.text.headline), detail: doc.text.detail, cta: { en: doc.text.cta, hi: doc.text.cta } },
      spa.goals[1],
      spa.goals[2],
    ],
  };
  const resize = (by: number) =>
    part && part !== "photo" && change({ scale: { ...doc.scale, [part]: clamp(doc.scale[part] + by, 0.6, 1.6) } });

  return (
    <div className="editor" ref={root}>
      <div className="bench">
        <div className="tools" role="toolbar" aria-label="Edit tools">
          <div className="ctx">
            <span className="what">{part ? partNames[part] : "Click a part of the ad"}</span>
            {part && part !== "photo" && (
              <>
                <button type="button" aria-label="Smaller text" onClick={() => resize(-0.1)} disabled={doc.scale[part] <= 0.61}>A−</button>
                <button type="button" aria-label="Larger text" onClick={() => resize(0.1)} disabled={doc.scale[part] >= 1.59}>A+</button>
              </>
            )}
            {part === "photo" && (
              <>
                <button type="button" onClick={() => file.current?.click()}>Replace</button>
                <button type="button" aria-label="Zoom out" onClick={() => change({ zoom: clamp(doc.zoom - 0.15, 1, 2.5) })} disabled={doc.zoom <= 1}>−</button>
                <button type="button" aria-label="Zoom in" onClick={() => change({ zoom: clamp(doc.zoom + 0.15, 1, 2.5) })} disabled={doc.zoom >= 2.5}>+</button>
              </>
            )}
          </div>
          <div className="colors" role="group" aria-label="Brand colours">
            {colorSets.map((s, i) => (
              <button key={s.label} type="button" aria-label={s.label} aria-pressed={i === doc.colors} style={{ background: s.c }} onClick={() => i !== doc.colors && change({ colors: i })} />
            ))}
          </div>
          <button
            type="button"
            className="undo"
            disabled={!past.length}
            onClick={() => {
              typing.current = null;
              setDoc(past[past.length - 1]);
              setPast(past.slice(0, -1));
            }}
          >
            Undo
          </button>
        </div>
        <div className="ad overlay f-serif live" data-size="4:5" ref={ad} style={{ "--c": colors.c, "--on": colors.on } as CSSProperties}>
          <div
            className={part === "photo" ? "pic sel" : "pic"}
            role="button"
            tabIndex={0}
            aria-label="Photo. Select to replace, zoom or move it."
            onPointerDown={dragPhoto}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                select("photo");
              }
            }}
          >
            <img src={doc.photo} alt="" draggable={false} style={photoStyle} />
          </div>
          <div className="msg">
            {box("name")}
            {box("headline")}
            <span className="row">
              {box("detail")}
              {box("cta")}
            </span>
          </div>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { swapPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        <p role={problem ? "alert" : undefined}>{problem || "Photos you add here stay on your device."}</p>
      </div>
      <div className="follow">
        <h3>The other sizes follow</h3>
        <p>Change the words, photo or colours once and the rest of the set updates with it.</p>
        <div>
          <Ad business={edited} goal={0} size="9:16" photoStyle={photoStyle} />
          <Ad business={edited} goal={0} size="1:1" photoStyle={photoStyle} />
        </div>
      </div>
    </div>
  );
}
