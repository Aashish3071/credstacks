"use client";

import { useState, type ReactNode } from "react";
import { lookChoices, MAX_LOOKS, pickLook } from "@/lib/studio/cinema";
import { IMAGE_CREDITS } from "@/lib/studio/credits";
import type { Intent } from "@/lib/studio/direction";
import { goals, langs } from "@/lib/studio/recipes";
import { newId } from "@/lib/studio/store";
import type { CreativeState } from "./ArtDirector";
import { useAvatars } from "./AvatarLibrary";
import { BlobImg } from "./BrandPage";
import type { Draft } from "./Create";
import { LogoControl } from "./LogoControl";
import { StyleReference } from "./ModelTools";
import { useStudio } from "./Studio";
import { SymbolIcon } from "./Symbol";

export type Panel = "product" | "avatar" | "look" | "ads" | "length" | "brand" | "more" | "";
const SHOWN = 6;
const credits = (n: number) => n + (n === 1 ? " credit" : " credits");

// One row under the prompt. Each button shows what is chosen now, and one opens at a time. Everything here is optional,
// except that a video needs a product photo and name.
export function Choices({ d, photo, set, state, update, changeIntent, open, setOpen, keepLogo, setKeepLogo, choosePhoto, addLink, setBusy, fail, brief }: {
  d: Draft; photo: string | null; set: (change: Partial<Draft>) => void;
  state: CreativeState; update: (change: Partial<CreativeState>) => void; changeIntent: (change: Partial<Intent>) => void;
  open: Panel; setOpen: (p: Panel) => void; keepLogo: boolean; setKeepLogo: (on: boolean) => void;
  choosePhoto: () => void; addLink: () => void; setBusy: (on: boolean) => void; fail: (message: string) => void; brief: string;
}) {
  const { brand, setBrand, say } = useStudio();
  const avatars = useAvatars();
  const [tab, setTab] = useState("Light");
  const [all, showAll] = useState(false);
  const format = d.format ?? "image";
  const video = format !== "image", ugc = format === "ugc";
  const direct = state.modelOnly !== false;
  const { intent } = state;
  const look = d.look ?? [];
  const tabs = lookChoices(ugc ? "ugc" : video ? "product" : "still");
  const shown = tabs.find((t) => t.label === tab) ?? tabs[0];
  const products = (brand.entries ?? []).filter((e) => e.kind === "Products");
  const saved = products.some((p) => p.photo === photo && p.name === d.subject.trim());
  const count = direct && !video ? state.variants ?? 1 : 1;
  const toggle = (id: Panel) => setOpen(open === id ? "" : id);

  const choice = (id: Panel, label: string, value: string, picture?: ReactNode) => (
    <button type="button" className="csChoice" aria-expanded={open === id} onClick={() => toggle(id)}>
      {picture}<span>{label}</span><b>{value}</b>
    </button>
  );
  const head = (title: string, text: string, link?: ReactNode) => (
    <div className="csPanelHead"><div><h2>{title}</h2><p>{text}</p></div><div>{link}<button type="button" className="link" onClick={() => setOpen("")}>Done</button></div></div>
  );
  const logo = <LogoControl value={d.mark ?? { logo: null }} onBusy={setBusy} onChange={(mark) => set({ mark })} />;
  const avatar = avatars.find((a) => a.key === (d.avatar && avatarKey(d.avatar)));

  return <>
    <div className="csChoices" role="group" aria-label="Options">
      {choice("product", "Product", d.subject || (photo ? "Photo added" : video ? "Add one" : "None"), photo && <BlobImg key={photo} id={photo} alt="" />)}
      {ugc && choice("avatar", "Avatar", d.avatar?.name ?? "Auto", avatar?.picture)}
      {choice("look", "Look", look.join(", ") || (state.inspiration ? "From your reference" : "Auto"))}
      {!video && choice("ads", "Ads", direct ? String(count) : "Editable text")}
      {format === "video" && choice("length", "Length", d.seconds ? d.seconds + " sec" : "Auto")}
      {choice("brand", "Brand", !video && d.mark?.logo ? "Logo added" : brand.name || "Not set")}
      {choice("more", "Language", video ? langs.find((l) => l.id === d.lang)?.label ?? "English" : intent.language || "English")}
    </div>

    {open === "product" && <section className="csPanel" aria-label="Product">
      {head("Product", products.length ? "Choose one you saved, or add a new one." : "Add a photo or a link. Save it to Brand to use it again.", <a href="#brand">Open Brand</a>)}
      <div className="csPicks">
        {products.map((p) => <button type="button" key={p.id} className="csPick" aria-pressed={!!photo && p.photo === photo && p.name === d.subject}
          onClick={() => set({ subject: p.name, detail: p.detail, photo: p.photo ?? null, source: undefined, importedPhoto: null })}>
          {p.photo ? <BlobImg key={p.photo} id={p.photo} alt="" /> : <span className="csBlank">{p.name.charAt(0)}</span>}<b>{p.name}</b>{p.detail}</button>)}
        <button type="button" className="csPick" onClick={choosePhoto}><span className="csBlank"><SymbolIcon name="add" /></span><b>{photo ? "Change the photo" : "Add a photo"}</b>From your device</button>
        <button type="button" className="csPick" onClick={addLink}><span className="csBlank"><SymbolIcon name="link" /></span><b>Paste a link</b>We read the photo and details</button>
      </div>
      <div className="csFieldsRow">
        <label>Product name<input value={d.subject} placeholder={video ? "Needed for a video" : "Optional"} maxLength={video ? 60 : 80} onChange={(e) => set({ subject: e.target.value })} /></label>
        <label>Facts or offer<input value={d.detail} placeholder="Only what you can prove" maxLength={300} onChange={(e) => set({ detail: e.target.value })} /></label>
      </div>
      {(photo || d.subject) && <div className="csWords">{photo && d.subject.trim() && !saved && <button type="button" className="btn" onClick={() => {
        setBrand({ ...brand, entries: [{ id: newId(), kind: "Products", name: d.subject.trim().slice(0, 60), detail: d.detail.trim(), photo }, ...(brand.entries ?? [])] });
        say("Saved to Brand. You can choose it for any ad.");
      }}>Save to Brand</button>}
        <button type="button" className="link" onClick={() => set({ subject: "", detail: "", photo: null, source: undefined, importedPhoto: null })}>Remove from this ad</button></div>}
      {!photo && <small>For accurate packaging, add a clear product photo.</small>}
    </section>}

    {open === "avatar" && ugc && <section className="csPanel" aria-label="Avatar">
      {head("Avatar", "Who presents your ad. Auto picks someone who suits the product.")}
      <div className="csPicks">
        <button type="button" className="csPick" aria-pressed={!d.avatar} onClick={() => set({ avatar: undefined })}><span className="csBlank">Auto</span><b>Auto</b>We choose for you</button>
        {avatars.map((a) => <button type="button" key={a.key} className="csPick" aria-pressed={a === avatar} onClick={() => set({ avatar: a.choice })}>
          {a.picture ?? <span className="csBlank">{a.choice.name.charAt(0)}</span>}<b>{a.choice.name}</b><span className="csPickNote">{a.note}</span></button>)}
        <a className="csPick" href="#avatars"><span className="csBlank">＋</span><b>Describe your own</b>Look and voice</a>
      </div>
      <label className="csTick"><input type="checkbox" checked={d.mode === "custom"} onChange={(e) => set({ mode: e.target.checked ? "custom" : "auto" })} />I want to direct each shot myself</label>
      <label className="csTick"><input type="checkbox" checked={!!d.reuseStyle} onChange={(e) => set({ reuseStyle: e.target.checked })} />Keep the style of my last ad for this product</label>
    </section>}

    {open === "look" && <section className="csPanel" aria-label="Look">
      {head("Look", `Leave it on Auto, or pick up to ${MAX_LOOKS}. One of each kind.`)}
      <div className="csWords" role="group" aria-label="Kind of look">
        {tabs.map((t) => <button type="button" key={t.label} className="csWord" aria-pressed={t === shown} onClick={() => { setTab(t.label); showAll(false); }}>{t.label}</button>)}
      </div>
      {look.length > 0 && <div className="csWords" role="group" aria-label="Chosen looks">
        {look.map((n) => <button type="button" key={n} className="csChip" aria-label={"Remove " + n} onClick={() => set({ look: pickLook(look, n) })}>{n} ×</button>)}
        <button type="button" className="link" onClick={() => set({ look: [] })}>Back to Auto</button>
      </div>}
      <div className="csLooks">
        {(all ? shown.looks : shown.looks.slice(0, SHOWN)).map((x) => <button type="button" key={x.name} className="csWord" aria-pressed={look.includes(x.name)}
          disabled={pickLook(look, x.name) === look} onClick={() => set({ look: pickLook(look, x.name) })}><b>{x.name}</b><small>{x.job}</small></button>)}
      </div>
      {!all && shown.looks.length > SHOWN && <div><button type="button" className="link" onClick={() => showAll(true)}>Show all {shown.looks.length}</button></div>}
      {(video || direct) && <details className="csMore"><summary>Copy the feel of an ad you like{state.inspiration ? " · Added" : ""}</summary>
        <StyleReference brief={brief} value={state.inspiration ?? ""} change={(inspiration) => update({ inspiration })} busy={setBusy} fail={fail} /></details>}
    </section>}

    {open === "ads" && !video && <section className="csPanel" aria-label="Ads">
      {head("How many ads", "Two or three ads also use one free planning round.")}
      {direct && <div className="csWords" role="group" aria-label="Number of ads">
        {[1, 2, 3].map((n) => <button type="button" key={n} className="csWord" aria-pressed={count === n} onClick={() => update({ variants: n })}><b>{n} {n === 1 ? "ad" : "ads"}</b><small>{credits(n * IMAGE_CREDITS)}</small></button>)}
      </div>}
      <div className="csFieldsRow">
        {direct && count > 1 && <label>The ads should be<select value={state.campaign ? "campaign" : "independent"} onChange={(e) => update({ campaign: e.target.value === "campaign" })}>
          <option value="independent">Different ideas</option><option value="campaign">One campaign, different ads</option></select></label>}
        <label>Words and logo<select value={direct ? "built" : "layers"} onChange={(e) => update({ modelOnly: e.target.value === "built" })}>
          <option value="built">Designed into the picture</option><option value="layers">Separate layers I can edit</option></select></label>
      </div>
    </section>}

    {open === "length" && format === "video" && <section className="csPanel" aria-label="Length">
      {head("Length", "The storyboard shows the exact length and price before you pay.")}
      <div className="csWords" role="group" aria-label="Video length">
        {([[undefined, "Auto", "9 to 18 credits"], [15, "About 15 seconds", "About 9 credits"], [30, "About 30 seconds", "About 18 credits"]] as const).map(([n, label, price]) =>
          <button type="button" key={label} className="csWord" aria-pressed={d.seconds === n} onClick={() => set({ seconds: n })}><b>{label}</b><small>{price}</small></button>)}
      </div>
    </section>}

    {open === "brand" && <section className="csPanel" aria-label="Brand">
      {head("Brand", video ? "Your saved logo and colours go on the end card." : "Add your logo to this ad.", <a href="#brand-look">Change in Brand</a>)}
      {video ? <div className="csIdentity">{brand.logo && <BlobImg key={brand.logo} id={brand.logo} alt="Your logo" />}<b>{brand.name || "No brand name yet"}</b><i style={{ background: brand.main }} /><i style={{ background: brand.on }} /></div> : <>
        {logo}
        {direct && d.mark?.logo && <label className="csTick"><input type="checkbox" checked={keepLogo} onChange={(e) => setKeepLogo(e.target.checked)} />Keep my exact logo as a layer I can move</label>}
      </>}
    </section>}

    {open === "more" && <section className="csPanel" aria-label="Language, goal and audience">
      {head("Language, goal and audience", "All optional.")}
      <div className="csFieldsRow">
        {video ? <>
          <label>Language<select value={d.lang} onChange={(e) => set({ lang: e.target.value as Draft["lang"] })}>{langs.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
          <label>Goal<select value={d.goal ?? "intro"} onChange={(e) => set({ goal: e.target.value as Draft["goal"] })}>{goals.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select></label>
        </> : <>
          <label>Language<input maxLength={50} value={intent.language} onChange={(e) => changeIntent({ language: e.target.value })} /></label>
          <label>Goal<input maxLength={200} value={intent.objective} placeholder="e.g. More first orders" onChange={(e) => changeIntent({ objective: e.target.value })} /></label>
          <label>Who is it for?<input maxLength={200} value={intent.audience} placeholder="e.g. People with dry skin" onChange={(e) => changeIntent({ audience: e.target.value })} /></label>
        </>}
      </div>
    </section>}
  </>;
}
const avatarKey = (a: NonNullable<Draft["avatar"]>) => a.kind === "saved" ? a.itemId : a.kind + ":" + a.name;
