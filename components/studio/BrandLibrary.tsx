"use client";

import { useEffect, useRef, useState } from "react";
import { newId, saveBlob, type BrandEntry } from "@/lib/studio/store";
import { shrink } from "@/lib/studio/media";
import { BlobImg } from "./BrandPage";
import { blank } from "./Create";
import { go, useStudio } from "./Studio";
import { SymbolIcon } from "./Symbol";

function EntryForm({ initial, close }: { initial: BrandEntry; close: () => void }) {
  const { brand, setBrand } = useStudio();
  const modal = useRef<HTMLDialogElement>(null);
  const [entry, update] = useState(initial);
  const [busy, pending] = useState(false);
  const [error, fail] = useState("");
  const [removing, confirm] = useState(false);
  const { id } = entry;
  const entries = brand.entries ?? [];
  const exists = entries.some((e) => e.id === id);
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  async function save() {
    pending(true);
    try {
      const file = modal.current?.querySelector<HTMLInputElement>('input[type="file"]')?.files?.[0];
      const photo = file ? await saveBlob(await shrink(file)) : entry.photo;
      const next = { ...entry, name: entry.name.trim(), detail: entry.detail.trim(), photo };
      setBrand({ ...brand, entries: [next, ...entries.filter((e) => e.id !== id)] });
      close();
    } catch {
      fail("The photo couldn’t be saved. Try a smaller JPG or PNG.");
    } finally {
      pending(false);
    }
  }
  return (
    <dialog
      ref={modal}
      className="bkDialog"
      aria-labelledby="entry-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !removing) void save();
        }}
      >
        <header>
          <h2 id="entry-heading">
            {exists ? "Edit" : "Add"} product
          </h2>
          <button type="button" aria-label="Close" disabled={busy} onClick={close}>
            ×
          </button>
        </header>
        <label className="field">
          <span>Name</span>
          <input
            required
            pattern=".*\S.*"
            maxLength={60}
            value={entry.name}
            placeholder="Product name"
            onChange={(e) => update({ ...entry, name: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Facts or offer</span>
          <textarea
            rows={2}
            maxLength={300}
            placeholder="Only what you can prove"
            value={entry.detail}
            onChange={(e) => update({ ...entry, detail: e.target.value })}
          />
        </label>
        <label className="field">
          <span>{entry.photo ? "Replace photo" : "Product photo"}</span>
          <input type="file" accept="image/*" required={!entry.photo} />
        </label>
        {brand.photos.length > 0 && (
          <div className="bkPhotos">
            {brand.photos.map((photo, i) => (
              <button
                key={photo}
                type="button"
                aria-label={"Use photo " + (i + 1)}
                aria-pressed={entry.photo === photo}
                onClick={() => {
                  const input = modal.current?.querySelector<HTMLInputElement>("input[type=file]");
                  if (input) input.value = "";
                  update({ ...entry, photo });
                }}
              >
                <BlobImg id={photo} alt="" />
              </button>
            ))}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {removing ? (
          <footer>
            Remove this product?
            <button type="button" onClick={() => confirm(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="bkPrimary"
              onClick={() => {
                setBrand({ ...brand, entries: entries.filter((e) => e.id !== id) });
                close();
              }}
            >
              Confirm removal
            </button>
          </footer>
        ) : (
          <footer>
            {exists && (
              <button type="button" disabled={busy} onClick={() => confirm(true)}>
                Remove
              </button>
            )}
            <button
              className="bkPrimary"
              disabled={busy || !entry.name.trim()}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}

export function Products() {
  const { brand, draft } = useStudio();
  const [editor, edit] = useState<BrandEntry>();
  const products = (brand.entries ?? []).filter((e) => e.kind === "Products");
  return (
    <section>
      <header>
        <h2>Products</h2>
        <button onClick={() => edit({ id: newId(), kind: "Products", name: "", detail: "" })}>＋ Add product</button>
      </header>
      <p>Save a photo and the facts once, then choose the product in any ad.</p>
      {products.map((entry) => (
        <div className="bkRow" key={entry.id}>
          <button onClick={() => edit(entry)}>
            {entry.photo ? <BlobImg key={entry.photo} id={entry.photo} alt="" /> : <SymbolIcon name="image" />}
            <span>
              <b>{entry.name}</b>
              <small>{entry.detail || "Edit details"}</small>
            </span>
            <i>›</i>
          </button>
          <button
            onClick={() => {
              draft.current = { ...blank, format: draft.current?.format, subject: entry.name, detail: entry.detail, photo: entry.photo ?? null };
              go("studio");
            }}
          >
            Create ad
          </button>
        </div>
      ))}
      {!products.length && <div className="bkEmpty">Add your first product to use it in any ad.</div>}
      {editor && <EntryForm initial={editor} close={() => edit(undefined)} />}
    </section>
  );
}

export function WebsiteSetup() {
  const { brand, setBrand, say } = useStudio();
  const [url, change] = useState(brand.website ?? "");
  const [loading, wait] = useState(false);
  const [message, report] = useState("");
  const [suggestion, review] = useState<{ website: string; name: string; description: string }>();
  async function setup() {
    wait(true);
    report("");
    review(undefined);
    try {
      const response = await fetch("/api/studio/brand/website", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!response.ok) throw Error();
      const data = await response.json();
      review({ ...data, name: brand.name || data.name, description: brand.description || data.description });
    } catch {
      report("Couldn’t read this site. Check the public URL or fill in the details below.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="bkSetup">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void setup();
        }}
      >
        <div>
          <strong>Set up your brand from your website</strong>
          <small>Review the name and description before saving.</small>
        </div>
        <label>
          <SymbolIcon name="link" />
          <input
            required
            aria-label="Public website"
            placeholder="https://yourbrand.com"
            maxLength={500}
            value={url}
            onChange={(e) => {
              change(e.target.value);
              review(undefined);
            }}
            disabled={loading}
          />
        </label>
        <button className="bkPrimary" disabled={loading}>
          {loading ? "Reading…" : "Set up"}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
      {suggestion && (
        <div className="bkReview">
          <label className="field">
            <span>Business name</span>
            <input
              maxLength={40}
              value={suggestion.name}
              onChange={(e) => review({ ...suggestion, name: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Brand description</span>
            <textarea
              rows={3}
              maxLength={320}
              value={suggestion.description}
              onChange={(e) => review({ ...suggestion, description: e.target.value })}
            />
          </label>
          <footer>
            <button onClick={() => review(undefined)}>Cancel</button>
            <button
              className="bkPrimary"
              disabled={!suggestion.name.trim()}
              onClick={() => {
                setBrand({
                  ...brand,
                  name: suggestion.name.trim(),
                  website: suggestion.website,
                  description: suggestion.description,
                });
                change(suggestion.website);
                review(undefined);
                say("Saved.");
              }}
            >
              Save
            </button>
          </footer>
        </div>
      )}
    </div>
  );
}
