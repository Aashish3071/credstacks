"use client";

import { useEffect, useState } from "react";
import { businesses } from "@/lib/samples";
import { fonts, newDoc, readableOn } from "@/lib/studio/doc";
import { shrink, shrinkLogo } from "@/lib/studio/media";
import { getBlob, saveBlob, type Brand } from "@/lib/studio/store";
import { AdCanvas } from "./AdCanvas";
import { go, useStudio } from "./Studio";

export function BlobImg({ id, alt }: { id: string; alt: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let url: string | undefined;
    let gone = false;
    getBlob(id).then((b) => {
      if (b && !gone) setSrc((url = URL.createObjectURL(b)));
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return src ? <img src={src} alt={alt} /> : <span className="blank" />;
}

export function SampleBusinesses({ title, then }: { title: string; then: string }) {
  const { setBrand, say } = useStudio();
  async function use(b: (typeof businesses)[number]) {
    try {
      const res = await fetch(b.photo);
      if (!res.ok) throw new Error();
      const photo = await saveBlob(await res.blob());
      setBrand({ name: b.name, type: b.type, main: b.color, on: b.onColor, font: b.font, logo: null, photos: [photo] });
      go(then);
    } catch {
      say("That sample didn't load. Check your connection and try again.");
    }
  }
  return (
    <div className="samples">
      <p>{title}</p>
      <ul>
        {businesses.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => use(b)}>
              <img src={b.photo} alt="" style={{ objectPosition: b.focus }} />
              <span><b>{b.name}</b><small>{b.type}</small></span>
              <span aria-hidden="true">→</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const types = ["E-commerce", "Automotive", "Spa", "Salon", "Clinic", "Café or restaurant", "Local shop", "Services", "Other"];

export function BrandPage() {
  const { brand, setBrand, say } = useStudio();
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<Brand>) => setBrand({ ...brand, ...change });

  async function addPhotos(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    const made: string[] = [];
    for (const f of [...list].slice(0, 12)) {
      try {
        made.push(await saveBlob(await shrink(f)));
      } catch (err) {
        say(err instanceof Error ? err.message : "That photo didn't open.");
      }
    }
    if (made.length) set({ photos: [...made, ...brand.photos] });
    setBusy(false);
  }
  async function addLogo(f: File | undefined) {
    if (!f) return;
    try {
      const { blob, color } = await shrinkLogo(f);
      const logo = await saveBlob(blob);
      // Colours the person already chose stay as they are.
      const untouched = brand.main === "#121212" && color;
      set({ logo, ...(untouched && { main: color, on: readableOn(color) }) });
      if (untouched) say("We took your main colour from the logo. Change it below if it isn’t right.");
    } catch (err) {
      say(err instanceof Error ? err.message : "That logo didn't open.");
    }
  }

  const preview = newDoc({
    layout: "panel", font: brand.font, main: brand.main, on: brand.on, logo: brand.logo,
    media: brand.photos[0] ? { blob: brand.photos[0], kind: "image" } : null,
    name: brand.name || "Your business", headline: "This is how your ads will look", detail: "₹999", cta: "Shop now",
  });

  return (
    <div className="two">
      <div className="form">
        <h1>Your brand</h1>
        <p className="lead">Every new ad uses these. Changes save as you make them.</p>
        <div className="pair">
          <label className="field">
            <span>Business name</span>
            <input value={brand.name} maxLength={40} autoComplete="organization" onChange={(e) => set({ name: e.target.value })} />
          </label>
          <label className="field">
            <span>Type of business</span>
            <select value={types.includes(brand.type) || !brand.type ? brand.type : "Other"} onChange={(e) => set({ type: e.target.value })}>
              <option value="" disabled>Choose one</option>
              {types.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        <div className="field">
          <span>Logo</span>
          <div className="line">
            {brand.logo && <div className="logo-box" style={{ background: brand.main }}><BlobImg id={brand.logo} alt="Your logo" /></div>}
            <label className="btn file">{brand.logo ? "Replace" : "Add logo"}<input type="file" accept="image/*" onChange={(e) => { addLogo(e.target.files?.[0]); e.target.value = ""; }} /></label>
            {brand.logo && <button type="button" className="link" onClick={() => set({ logo: null })}>Remove</button>}
          </div>
          <small>A PNG with a see-through background works best. Without a logo, ads show your business name.</small>
        </div>
        <div className="field">
          <span>Colours</span>
          <div className="line">
            <label className="swatch"><input type="color" value={brand.main} onChange={(e) => set({ main: e.target.value, on: readableOn(e.target.value) })} />Main</label>
            <label className="swatch"><input type="color" value={brand.on} onChange={(e) => set({ on: e.target.value })} />Words</label>
          </div>
        </div>
        <fieldset className="field">
          <legend>Headline style</legend>
          <div className="pills">
            {fonts.map((f) => (
              <button key={f.id} type="button" aria-pressed={brand.font === f.id} style={{ fontFamily: f.family }} onClick={() => set({ font: f.id })}>{f.label}</button>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <span>Photos</span>
          <ul className="strip">
            <li>
              <label className="add">{busy ? "Adding…" : "Add photos"}<input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} /></label>
            </li>
            {brand.photos.map((id, i) => (
              <li key={id}>
                <BlobImg id={id} alt={`Photo ${i + 1}`} />
                <button type="button" className="x" aria-label={`Remove photo ${i + 1}`} onClick={() => set({ photos: brand.photos.filter((p) => p !== id) })}>×</button>
              </li>
            ))}
          </ul>
          <small>Products, your shop, your team or your work.</small>
        </div>
        <a className="btn blue" href="#new">Make an ad</a>
        {!brand.name && !brand.photos.length && <details><summary>Use a sample business</summary><SampleBusinesses title="Choose a sample to fill in your brand details" then="brand" /></details>}
      </div>
      <aside className="show"><h2>Brand preview</h2><AdCanvas doc={preview} size="4:5" label="Preview of an ad in your brand" /></aside>
    </div>
  );
}
