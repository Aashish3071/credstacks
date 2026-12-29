"use client";

import { useRef } from "react";
import { IMAGE_CREDITS } from "@/lib/studio/credits";
import { fonts, newDoc, readableOn } from "@/lib/studio/doc";
import { staticSubject, type Direction, type Intent } from "@/lib/studio/direction";
import { getBlob } from "@/lib/studio/store";
import { shrink } from "@/lib/studio/media";
import type { Draft } from "./Create";
import { go, useStudio } from "./Studio";
import styles from "./ArtDirector.module.css";

export type CreativeState = {
  intent: Intent;
  options: Direction[];
  selected: number;
  custom: Direction;
  showBrand: boolean;
};
export function ArtDirector({ d, photo, set, busy, pendingLink, setBusy, fail }: {
  d: Draft; photo: string | null; set: (change: Partial<Draft>) => void;
  busy: boolean; pendingLink: boolean; setBusy: (v:boolean) => void; fail: (message:string) => void;
}) {
  const { left, add, brand } = useStudio();
  const lock = useRef(false);
  const state: CreativeState = d.creative ?? {
    intent: { facts:d.detail, audience:"", objective:"", style:"", language:"English" },
    custom: { title:"My own direction", scene:"", headline:d.subject, cta:"Shop now",
      font:brand.font, color:brand.main, position:"bottom", align:"left", scale:1 },
    selected:-1, options:[], showBrand:true
  };
  const { intent, options, selected, custom } = state;
  const chosen = options[selected] ?? custom;
  const update = (change: Partial<CreativeState>) => set({ creative: {...state,...change} });
  const changeIntent = (change: Partial<Intent>) => update({intent:{...intent,...change}, options:[], selected:-1, custom:{...custom,scene:""}});
  const edit = (patch: Partial<Direction>) => selected < 0 ? update({custom:{...custom,...patch}})
    : update({options:options.map((x,i) => i === selected ? {...x,...patch} : x)});
  const enough = left?.on && left.credit >= IMAGE_CREDITS;
  const price = IMAGE_CREDITS + (IMAGE_CREDITS === 1 ? " credit" : " credits");
  const subject = staticSubject(d.subject, photo, intent.style, intent.facts);
  async function run(plan: boolean) {
    if (busy || pendingLink || lock.current || !enough) return;
    if (!subject) return fail("Import a link, add a photo or write a prompt.");
    lock.current = true;
    setBusy(true);
    fail("");
    try {
      const reference = photo ? await getBlob(photo) : null;
      if (photo && !reference) throw new Error("Add the reference photo again.");
      if (plan) {
        const body = new FormData();
        body.set("subject",subject);
        body.set("intent",JSON.stringify(intent));
        if (reference) body.set("photo",await shrink(reference,1024),"photo.jpg");
        const res = await fetch("/api/studio/directions",{method:"POST",body});
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Couldn’t plan your concepts.");
        update({options:result.ideas, selected:0});
        return;
      }
      const direction = {...chosen, scene:chosen.scene.trim() || intent.style.trim() ||
        "Design an original campaign visual tailored to the brief and the product."};
      const {color, font, headline, cta, position, align, scale} = direction;
      const doc = newDoc({layout:"overlay",font,main:color,on:readableOn(color),
        logo:state.showBrand ? brand.logo : null, name:state.showBrand ? brand.name : "",
        media:null, headline, detail:"", cta});
      doc.art = {position,align,scale};
      await add({name:subject+" · "+direction.title,kind:"image",size:"4:5",status:"working",doc,
        ask:{photo,brief:{kind:"image",subject,goal:d.goal ?? "intro",scene:"studio",motion:"reveal",
          color,business:brand.type,hasPhoto:!!photo,art:{intent,direction}}}});
      go("library");
    } catch (e) { fail(e instanceof Error ? e.message : "Please try again."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <fieldset className={styles.panel} disabled={busy}>
    <div className={styles.row}>
      <label>Audience<input maxLength={200} value={intent.audience} placeholder="Who should see this?" onChange={e=>changeIntent({audience:e.target.value})}/></label>
      <label>Campaign objective<input maxLength={200} value={intent.objective} placeholder="Drive first orders" onChange={e=>changeIntent({objective:e.target.value})}/></label>
      <label>Copy language<input maxLength={50} value={intent.language} onChange={e=>changeIntent({language:e.target.value})}/></label>
    </div>
    <label>Creative prompt<textarea rows={3} maxLength={1500} value={intent.style} placeholder="Describe your ad, e.g. a tan leather bag on a marble bench in late afternoon sunlight." onChange={e=>changeIntent({style:e.target.value})}/></label>
    <div className={styles.actions}>
      <button type="button" className="btn" disabled={pendingLink || !enough} onClick={()=>run(true)}>{options.length ? "Rethink concepts" : "Suggest 3 concepts"}</button>
      <small>0 Studio credits · Limited planning rounds. You can also go straight to generation.</small>
    </div>
    {options.length > 0 && <div className={styles.cards} role="group" aria-label="Choose a concept">
      {options.map((x,i)=><button type="button" key={i} aria-pressed={selected===i} onClick={()=>update({selected:i})}>
        <span style={{background:x.color}}/>{x.title}<strong>{x.headline}</strong><small>{x.scene}</small>
      </button>)}
      <button type="button" aria-pressed={selected===-1} onClick={()=>update({selected:-1})}>Use my own direction</button>
    </div>}
    {options.length > 0 && <label>{chosen.title}<textarea rows={3} maxLength={1800} value={chosen.scene} placeholder="Optional visual instructions, e.g. studio macro on a wet glass shelf with a pear in soft focus" onChange={e=>edit({scene:e.target.value})}/></label>}
    <div className={styles.row}>
      <label>Headline<input maxLength={100} value={chosen.headline} placeholder="Leave empty to omit" onChange={e=>edit({headline:e.target.value})}/></label>
      <label>Button text<input maxLength={35} value={chosen.cta} placeholder="Leave empty to omit" onChange={e=>edit({cta:e.target.value})}/></label>
    </div>
    <details><summary>Typography, placement and branding</summary>
      <div className={styles.row}>
        <label>Typeface<select value={chosen.font} onChange={e=>edit({font:e.target.value as Direction["font"]})}>{fonts.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
        <label>Copy position<select value={chosen.position} onChange={e=>edit({position:e.target.value as Direction["position"]})}><option value="top">Top</option><option value="bottom">Bottom</option></select></label>
        <label>Alignment<select value={chosen.align} onChange={e=>edit({align:e.target.value as Direction["align"]})}><option>left</option><option>center</option><option>right</option></select></label>
        <label>Shade<input type="color" value={chosen.color} onChange={e=>edit({color:e.target.value})}/></label>
        <label>Headline size<input type="range" min=".65" max="1.3" step=".01" value={chosen.scale} onChange={e=>edit({scale:Number(e.target.value)})}/></label>
      </div>
      <label><input type="checkbox" checked={state.showBrand} onChange={e=>update({showBrand:e.target.checked})}/> Include brand name or logo</label>
    </details>
    <div className={styles.actions}>
      <small role="status">{busy ? "Working…" : !left ? "Sign in to generate." : !left.on ? "AI is currently unavailable." : !enough ? "You need more credits to generate this ad." : "One editable feed ad · "+(left.credit>=100000 ? "Unlimited Studio credits" : left.credit+" credits available")}</small>
      <button type="button" className="btn main" disabled={pendingLink || !enough} onClick={()=>run(false)}>Generate AI ad · {price}</button>
    </div>
  </fieldset>;
}
