"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/lib/studio/project";
import { projects } from "./Conversation";
import { useStudio } from "./Studio";
import { BlobImg } from "./BrandPage";
import { AdCanvas } from "./AdCanvas";

const formats = [
  ["static", "Static ad", "Direct a scene or use a free template", "/art0.webp", "AI creative"],
  ["video", "Product video", "Plan a sequence of shots", "/pair1.webp", "AI clips"],
  ["ugc", "UGC ad", "Script a presenter demo", "/art2.webp", "30 seconds"],
];

export function Workspace({ account }: {account: boolean}) {
  const {items, draft, brand} = useStudio();
  const [plans, setPlans] = useState<Project[]>([]);
  const [subject, setSubject] = useState(draft.current?.subject);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    if (account) projects().then(rows => { if (active) setPlans(rows); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [account]);
  const recent = [
    ...items.map(item => ({
      href: item.status === "ready" ? "#edit-" + item.id : item.project ? "#board-" + item.project : "#library",
      name: item.name, updated: item.updated,
      label: item.status === "ready" ? (item.kind === "image" ? "Static ad" : "Video") : item.status === "working" ? "Rendering" : "Needs review",
      preview: item.doc.media || item.doc.shots?.length ? <AdCanvas doc={item.doc} size={item.size} label="" /> : null,
    })),
    ...plans.filter(p => !items.some(i => i.project === p.id || i.id === p.item)).map(p => ({
      href: "#board-" + p.id, name: p.pack.subject, updated: p.updated, label: "Storyboard",
      preview: <BlobImg id={p.pack.photo} alt="" />,
    })),
  ].sort((a,b) => b.updated - a.updated).slice(0,6);
  return <div className="workspace">
    <h1>Studio home</h1>
    <p className="lead">Choose an ad format or pick up a recent project.</p>
    {subject && <div className="wsSource">Using {subject} <button className="link" onClick={() => {draft.current = null; setSubject(undefined);}}>Clear product</button></div>}
    <div className="wsTypes">
      {formats.map(([to,title,help,image,badge]) => <a key={to} href={"#"+to}>
        <div className="wsArt"><img src={image} alt=""/><span>{badge}</span></div>
        <div><b>{title}</b><small>{help}</small></div>
      </a>)}
    </div>
    <div className="wsLinks"><a href="#motion">Animate a photo for free →</a><a href="#boards">All storyboards →</a></div>
    <div className="wsTitle"><h2>Recent projects</h2><a href="#library">View my ads →</a></div>
    {error && <p role="alert">Couldn’t load storyboards. Open All storyboards to try again.</p>}
    {recent.length ? <div className="wsRecent">{recent.map((r,i) => <a key={i} href={r.href}>
      <div>{r.preview ?? <span>Ad</span>}</div><section><b>{r.name}</b><small>{r.label} · {new Date(r.updated).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</small></section></a>)}</div>
      : <div className="wsEmpty"><b>Start with your product</b><p>Save photos, product details and brand colours once to reuse them across ads.</p><a href="#brand">{brand.name ? "Open brand kit" : "Set up brand kit"} →</a></div>}
  </div>;
}
