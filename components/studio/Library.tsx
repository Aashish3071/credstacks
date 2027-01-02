"use client";

import { useEffect, useRef, useState } from "react";
import { imageSizes as sizes } from "@/lib/studio/doc";
import type { Item } from "@/lib/studio/store";
import { Versions } from "./Versions";
import { AdCanvas } from "./AdCanvas";
import { Download } from "./Download";
import { go, useStudio } from "./Studio";
import { BlobImg } from "./BrandPage";
import { projects } from "@/lib/studio/api";
import { kindLabels, kindOf, unfinished } from "@/lib/studio/board";
import type { Project } from "@/lib/studio/project";

const filters = [
  { id: "all", label: "All" },
  { id: "static", label: "Static" },
  { id: "video", label: "Product video" },
  { id: "ugc", label: "UGC" },
  { id: "edit", label: "Edited" },
  { id: "board", label: "Storyboards" },
] as const;
type Filter = (typeof filters)[number]["id"];

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

type Row = { id: string; name: string; created: number; updated: number; item?: Item; plan?: Project };

// Finished ads, storyboards nobody has generated yet, and edited videos, in one place.
export function Library({ account, initial = "all" }: { account: boolean; initial?: Filter }) {
  const { items, draft } = useStudio();
  const [filter, setFilter] = useState<Filter>(initial);
  const [sort, order] = useState("updated");
  const [find, setFind] = useState("");
  const [saving, setSaving] = useState<Item | null>(null);
  const [plans, setPlans] = useState<Project[]>([]);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let active = true;
    if (account) projects().then((rows) => { if (active) setPlans(rows); }).catch(() => { if (active) setMissing(true); });
    return () => { active = false; };
  }, [account]);

  const rows: Row[] = [
    ...items.map((item) => ({ id: item.id, name: item.name, created: item.created, updated: item.updated, item })),
    ...unfinished(plans, items).map((plan) => ({ id: plan.id, name: plan.pack.subject + " · " + plan.concepts[plan.selected].title,
      created: plan.updated, updated: plan.updated, plan })),
  ];
  const fits = (r: Row) => filter === "all" || (filter === "board" ? !!r.plan : !!r.item && kindOf(r.item) === filter);
  const shown = rows.filter((r) => fits(r) && r.name.toLowerCase().includes(find.trim().toLowerCase()))
    .sort((a,b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "created" ? b.created - a.created : b.updated - a.updated);
  return (
    <>
      <div className="wsTitle"><h1>My ads</h1><div className="studioLibraryActions"><a className="btn main" href="#studio" onClick={()=>{draft.current=null;}}>＋ Create</a></div></div>
      <p className="lead">Finished ads, storyboards you haven’t generated, and videos you edited.</p>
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
      {missing && <p role="alert">Couldn’t load your storyboards. Check your connection and open My ads again.</p>}
      {!rows.length ? <div className="wsEmpty"><b>No saved ads yet</b><p>Write what you want and the studio makes it.</p><a href="#studio">Make your first ad →</a></div> : shown.length ? (
        <ul className="grid">
          {shown.map((r) => r.item ? <Card key={r.id} item={r.item} onDownload={() => setSaving(r.item!)} /> : <Draft key={r.id} plan={r.plan!} />)}
        </ul>
      ) : (
        <p className="none">{filter === "board" && !find ? "No storyboards waiting. Every one you planned has been made." : "No ads match."} <button type="button" className="link" onClick={() => { setFilter("all"); setFind(""); }}>Show all</button></p>
      )}
      {saving && <Download item={saving} onClose={() => setSaving(null)} />}
    </>
  );
}

// A storyboard that hasn't been generated. Continue opens it where it was left.
function Draft({ plan }: { plan: Project }) {
  const idea = plan.concepts[plan.selected];
  return <li>
    <div className="tile"><a href={"#board-" + plan.id} aria-label={"Continue " + plan.pack.subject}>
      {idea.preview ? <BlobImg id={idea.preview} alt="" /> : <BlobImg id={plan.pack.photo} alt="" />}</a>
      <span className="kind">Storyboard</span></div>
    <div className="under"><div><b>{plan.pack.subject} · {idea.title}</b>
      <span>{plan.pack.adType === "ugc" ? "UGC" : "Product video"}, not generated yet, {day.format(plan.updated)}</span></div></div>
    <div className="wsActions"><a href={"#board-" + plan.id}>Continue</a></div>
  </li>;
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
        {status === "ready" && <span className="kind">{kindLabels[kindOf(item)]}</span>}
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
            <span>{kindLabels[kindOf(item)]}, {sizes.find((s) => s.id === item.size)!.label.toLowerCase()}, {day.format(item.created)}</span>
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
