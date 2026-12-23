"use client";

import { useEffect, useRef, useState } from "react";
import { sizes } from "@/lib/studio/doc";
import { goals } from "@/lib/studio/recipes";
import type { Item } from "@/lib/studio/store";
import { AdCanvas } from "./AdCanvas";
import { Download } from "./Download";
import { SampleBusinesses } from "./BrandPage";
import { go, useStudio } from "./Studio";

const filters = [
  { id: "all", label: "All" },
  { id: "image", label: "Images" },
  { id: "video", label: "Videos" },
] as const;

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

export function Library() {
  const { items, brand } = useStudio();
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [find, setFind] = useState("");
  const [saving, setSaving] = useState<Item | null>(null);

  if (!items.length) {
    return <section className="starter">
      <h1>{brand.name || "Your library"}</h1>
      <p className="lead">Your ads will appear here. Choose a starting point.</p>
      <div className="launch">
        <a href="#new-video"><b>Product video ↗</b><span>Animate a photo or request an AI clip</span></a>
        <a href="#new-image"><b>Image ad ↗</b><span>Create a still for feed, story or square</span></a>
        <a href="#brief"><b>Creator brief ↗</b><span>Write and download a three-shot script</span></a>
      </div>
      <a className="more" href="#brand">{brand.name ? "Edit brand kit" : "Set up your brand"}</a>
      {!brand.name && !brand.photos.length && !brand.logo && <SampleBusinesses title="Explore with a sample brand" then="new" />}
    </section>;
  }

  const shown = items.filter((i) => (filter === "all" || i.kind === filter) && i.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <>
      <h1>{brand.name || "Library"}</h1>
      <div className="quick"><span>Start with a goal</span>{goals.map(g=><a key={g.id} href={"#new-"+g.id}>{g.label}</a>)}</div>
      <div className="head">
        <div className="pills" role="group" aria-label="Show">
          {filters.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
        <input type="search" aria-label="Search your ads" placeholder="Search" value={find} onChange={(e) => setFind(e.target.value)} />
      </div>
      {shown.length ? (
        <ul className="grid">
          {shown.map((i) => <Card key={i.id} item={i} onDownload={() => setSaving(i)} />)}
        </ul>
      ) : (
        <p className="none">No ads match. <button type="button" className="link" onClick={() => { setFilter("all"); setFind(""); }}>Show all</button></p>
      )}
      {saving && <Download item={saving} onClose={() => setSaving(null)} />}
    </>
  );
}

function Card({ item, onDownload }: { item: Item; onDownload: () => void }) {
  const { patch, add, remove, retry } = useStudio();
  const [menu, setMenu] = useState(false);
  const [naming, setNaming] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { status } = item;

  useEffect(() => {
    if (!menu) return;
    box.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setMenu(false);
    };
    addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", close);
    };
  }, [menu]);

  const rename = (value: string) => {
    setNaming(false);
    const name = value.trim();
    if (name && name !== item.name) patch(item.id, { name });
  };
  const copy = () => {
    const { id, created, updated, ...rest } = item;
    return add({ ...rest, name: `${item.name} copy` });
  };
  const choice = (label: string, act: () => void) => (
    <button type="button" role="menuitem" onClick={() => { setMenu(false); act(); }}>{label}</button>
  );

  return (
    <li>
      <div className="tile">
        {status === "ready" ? (
          <a href={`#edit-${item.id}`} aria-label={`Edit ${item.name}`} data-size={item.size} data-kind={item.kind}>
            <AdCanvas doc={item.doc} size={item.size} label="" />
          </a>
        ) : status === "working" ? (
          <div className="wait" role="status">
            <i />
            <b>Making your {item.kind}</b>
            <span>{item.pack ? "Usually 1 to 4 minutes. You can keep working." : item.kind === "video" ? "Usually 1 to 3 minutes. You can keep working." : "Usually under a minute. Keep this page open."}</span>
          </div>
        ) : (
          <div className="wait">
            <b>This one didn’t work</b>
            <span>{item.error}</span>
            <button type="button" className="btn" onClick={() => retry(item)}>Try again</button>
          </div>
        )}
      </div>
      <div className="under">
        {naming ? (
          <input autoFocus aria-label="Name" defaultValue={item.name} maxLength={60} onFocus={(e) => e.target.select()} onBlur={(e) => rename(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") setNaming(false);
            }} />
        ) : (
          <div>
            <b>{item.name}</b>
            <span>{item.kind === "video" ? "Video" : "Image"}, {sizes.find((s) => s.id === item.size)!.label.toLowerCase()}, {day.format(item.created)}</span>
          </div>
        )}
        <div className="more-menu" ref={box}>
          <button type="button" className="dots" aria-label={`Options for ${item.name}`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></svg>
          </button>
          {menu && (
            <div role="menu">
              {status === "ready" && choice("Edit", () => go(`edit-${item.id}`))}
              {status === "ready" && choice("Download", onDownload)}
              {!(item.pack && status === "working") && choice("Rename", () => setNaming(true))}
              {status === "ready" && choice("Duplicate", copy)}
              {choice("Delete", () => remove(item))}
            </div>
          )}
        </div>
      </div>
      {item.note && status === "ready" && (
        <p className="note">{item.note} <button type="button" className="link" onClick={() => patch(item.id, { note: undefined })}>Looks fine</button></p>
      )}
    </li>
  );
}
