"use client";

import { useEffect, useState } from "react";
import { fonts, readableOn } from "@/lib/studio/doc";
import { shrink, shrinkLogo } from "@/lib/studio/media";
import { getBlob, saveBlob, type Brand } from "@/lib/studio/store";
import { Products, WebsiteSetup } from "./BrandLibrary";
import { AvatarLibrary } from "./AvatarLibrary";
import { useStudio } from "./Studio";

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

const types = ["E-commerce", "Automotive", "Spa", "Salon", "Clinic", "Café or restaurant", "Local shop", "Services", "Other"];

const tabs = [["brand", "Products"], ["avatars", "Avatars"], ["brand-look", "Logo & colours"]] as const;

// Saved once here, used by every ad.
export function BrandPage({ tab }: { tab: string }) {
  return (
    <>
      <div className="wsTitle"><h1>Brand</h1></div>
      <p className="lead">Save things once here and every ad can use them.</p>
      <nav className="pills brandTabs" aria-label="Brand">
        {tabs.map(([id, label]) => <a key={id} href={"#" + id} aria-current={tab === id ? "page" : undefined}>{label}</a>)}
      </nav>
      {tab === "avatars" ? <AvatarLibrary /> : <div className="bk"><div className="bkBody">{tab === "brand-look" ? <Identity /> : <Products />}</div></div>}
    </>
  );
}

function Identity() {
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

  return (
    <>
    <WebsiteSetup />
    <section>
      <header><h2>Logo and colours</h2></header>
      <p>Changes save by themselves and apply to new ads.</p>
      <div className="form">
        <label className="field"><span>Website</span>
          <input type="url" value={brand.website ?? ""} placeholder="https://example.com" maxLength={500} onChange={e => set({ website: e.target.value })} />
        </label>
        <label className="field"><span>Brand description</span>
          <textarea rows={3} maxLength={320} value={brand.description ?? ""} onChange={e => set({ description: e.target.value })} />
        </label>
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
      </div>
    </section>
    </>
  );
}
