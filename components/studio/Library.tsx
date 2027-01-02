"use client";

import { useEffect, useRef, useState } from "react";
import { imageSizes as sizes } from "@/lib/studio/doc";
import type { Item } from "@/lib/studio/store";
import { Versions } from "./Versions";
import { AdCanvas } from "./AdCanvas";
import { Download } from "./Download";
import { go, useStudio } from "./Studio";

const filters = [
  { id: "all", label: "All" },
  { id: "image", label: "Images" },
  { id: "video", label: "Videos" },
] as const;

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

export function Library() {
  const { items, draft } = useStudio();
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [sort, order] = useState("updated");
  const [find, setFind] = useState("");
  const [saving, setSaving] = useState<Item | null>(null);

  const shown = items.filter((i) => (filter === "all" || i.kind === filter) && i.name.toLowerCase().includes(find.trim().toLowerCase())).sort((a,b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "created" ? b.created - a.created : b.updated - a.updated);
  return (
    <>
      <div className="wsTitle"><h1>My ads</h1><div className="studioLibraryActions"><a className="btn" href="#upload">Edit a video</a><a className="btn main" href="#studio" onClick={()=>{draft.current=null;}}>＋ Create ad</a></div></div>
      <p className="lead">Edit, duplicate and download your designs. <a href="#boards">Open video storyboards →</a></p>
      <div className="head">
        <div className="pills" role="group" aria-label="Show">
          {filters.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
        <input type="search" aria-label="Search your ads" placeholder="Search by name" value={find} onChange={(e) => setFind(e.target.value)} />
        <select aria-label="Sort ads" value={sort} onChange={e => order(e.target.value)}>
          <option value="updated">Last edited</option><option value="created">Newest first</option><option value="name">Name A–Z</option>
        </select>
      </div>
      {!items.length ? <div className="wsEmpty"><b>No saved ads yet</b><p>Generate your first ad from a link, image or prompt.</p><a href="#static">Start a static ad →</a></div> : shown.length ? (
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

export function Card({ item, onDownload }: { item: Item; onDownload: () => void }) {
  const [compare,setCompare]=useState(false);
  const { items, patch, add, remove, retry } = useStudio();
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
    return add({ ...rest, ...(item.ask?.brief.complete && {series:item.series??id,parentId:id}), name: `${item.name} copy` });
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
              {!(item.pack && status === "working") && choice("Rename", () => setNaming(true))}
              {status === "ready" && choice("Duplicate", copy)}
              {status === "ready" && choice("Download", onDownload)}
              {item.project && choice("Storyboard", () => go("board-" + item.project))}
              {choice("Delete", () => remove(item))}
            </div>
          )}
        </div>
      </div>
      <div className="wsActions">
        {status === "ready" && <><a href={"#edit-" + item.id}>Edit</a><button onClick={onDownload}>Download</button></>}
        {item.project && <a href={"#board-" + item.project}>Storyboard</a>}
      </div>
      {status==="ready" && item.ask?.brief.complete && (item.from || items.some(i=>i.id!==item.id && i.status==="ready" && (i.series??i.id)===(item.series??item.id))) &&
        <button type="button" className="link" style={{minHeight:44}} onClick={()=>setCompare(true)}>Compare versions</button>}
      {compare && <Versions item={item} items={items} close={()=>setCompare(false)}/>}
      {item.note && status === "ready" && (
        <p className="note">{item.note} <button type="button" className="link" onClick={() => patch(item.id, { note: undefined })}>Looks fine</button></p>
      )}
    </li>
  );
}
