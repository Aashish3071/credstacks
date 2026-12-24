"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { newId, saveBlob, type BrandEntry } from "@/lib/studio/store";
import { shrink } from "@/lib/studio/media";
import { BlobImg } from "./BrandPage";
import { go, useStudio } from "./Studio";
import { blank } from "./Create";

const groups = ["Products", "Avatars", "Voices"] as const;
const icons = {
  Products: "M5 7h14l2 14H3L5 7zm4 2V6a3 3 0 0 1 6 0v3",
  Avatars: "M4 21v-2a6 6 0 0 1 12 0v2M10 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8ZM19 6v6m-3-3h6",
  Voices: "M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4",
  Identity: "M12 3a9 9 0 1 0 0 18c3 0 0-5 3-5h2c7 0 4-13-5-13ZM7 12h.2M10 8h.2M15 8h.2",
  Search: "M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 6 6",
  Link: "M10 14l4-4m-6 1-3 3a4 4 0 0 0 6 6l3-3m-4-10 3-3a4 4 0 0 1 6 6l-3 3",
};
const hints = {
  Products: "Save a photo and product details to start your next ad.",
  Avatars: "Describe a fictional adult presenter for videos with a host.",
  Voices: "Choose a narrator for videos with spoken lines.",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

function EntryForm({ initial, close }: { initial: BrandEntry; close: () => void }) {
  const { brand, setBrand } = useStudio();
  const modal = useRef<HTMLDialogElement>(null);
  const [entry, update] = useState(initial);
  const [busy, pending] = useState(false);
  const [error, fail] = useState("");
  const [removing, confirm] = useState(false);
  const { kind, id } = entry;
  const product = kind === "Products";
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
      const others = entries
        .filter((e) => e.id !== id)
        .map((e) => (e.kind === kind && next.preferred ? { ...e, preferred: false } : e));
      setBrand({ ...brand, entries: [next, ...others] });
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
            {exists ? "Edit" : "Add"} {kind.slice(0, -1).toLowerCase()}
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
            placeholder={product ? "Product name" : kind === "Voices" ? "e.g. Launch narration" : "e.g. Studio host"}
            onChange={(e) => update({ ...entry, name: e.target.value })}
          />
        </label>
        {kind === "Voices" ? (
          <label className="field">
            <span>Narrator</span>
            <select
              value={entry.voice}
              onChange={(e) => update({ ...entry, voice: e.target.value as BrandEntry["voice"] })}
            >
              <option value="female">Female voice</option>
              <option value="male">Male voice</option>
            </select>
          </label>
        ) : (
          <label className="field">
            <span>{product ? "Offer or key detail" : "Appearance and styling"}</span>
            <textarea
              rows={product ? 2 : 4}
              required={!product}
              minLength={product ? 0 : 10}
              maxLength={product ? 40 : 250}
              placeholder={
                product
                  ? "Use a detail you can verify"
                  : "An adult with short curls and a denim jacket in a bright kitchen."
              }
              value={entry.detail}
              onChange={(e) => update({ ...entry, detail: e.target.value })}
            />
          </label>
        )}
        {product ? (
          <>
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
          </>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={!!entry.preferred}
              onChange={(e) => update({ ...entry, preferred: e.target.checked })}
            />{" "}
            Use as the default for new video concepts
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        {removing ? (
          <footer>
            Remove this {kind.slice(0, -1).toLowerCase()}?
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
              disabled={busy || !entry.name.trim() || (kind === "Avatars" && entry.detail.trim().length < 10)}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}

export function BrandLibrary({ children }: { children: ReactNode }) {
  const { brand, setBrand, draft } = useStudio();
  const [query, search] = useState("");
  const [active, select] = useState("Products");
  const [editor, edit] = useState<BrandEntry>();
  const [url, change] = useState(brand.website ?? "");
  const [loading, wait] = useState(false);
  const [message, report] = useState("");
  const [suggestion, review] = useState<{ website: string; name: string; description: string }>();
  const entries = brand.entries ?? [];
  const filter = query.trim().toLowerCase();
  useEffect(() => {
    if (filter) return;
    function track() {
      const current = [...groups, "Identity"]
        .reverse()
        .find((name) => (document.getElementById("bk" + name)?.getBoundingClientRect().top ?? Infinity) < 100);
      select(current ?? "Products");
    }
    window.addEventListener("scroll", track, { passive: true });
    return () => window.removeEventListener("scroll", track);
  }, [filter]);
  function jump(section: string) {
    search("");
    select(section);
    requestAnimationFrame(() => document.getElementById("bk" + section)?.scrollIntoView({ block: "start" }));
  }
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
      report("Couldn’t read this site. Check the public URL or fill in Identity below.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="bk">
      <aside className="bkNav">
        <h1>
          <a href="#studio" aria-label="Back to Studio">
            ←
          </a>{" "}
          Brand
        </h1>
        <label>
          <Icon name="Search" />
          <input
            type="search"
            aria-label="Search your brand"
            placeholder="Search your brand"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div>
          {[...groups, "Identity" as const].map((section) => (
            <button
              key={section}
              aria-current={section === active ? "location" : undefined}
              onClick={() => jump(section)}
            >
              <Icon name={section} />
              {section}
              {section !== "Identity" && <small>{entries.filter((e) => e.kind === section).length}</small>}
            </button>
          ))}
        </div>
      </aside>
      <div className="bkBody">
        <div className="bkTrail">
          Brand <span>/</span> <b>{filter ? "Search results" : active}</b>
        </div>
        {!filter && (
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
                <Icon name="Link" />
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
                      jump("Identity");
                    }}
                  >
                    Save to identity
                  </button>
                </footer>
              </div>
            )}
          </div>
        )}
        {groups.map((kind) => {
          const found = entries.filter(
            (e) => e.kind === kind && [kind, e.name, e.detail, e.voice].join(" ").toLowerCase().includes(filter),
          );
          if (filter && !found.length) return null;
          return (
            <section key={kind} id={"bk" + kind}>
              <header>
                <h2>{kind}</h2>
                <button
                  onClick={() => {
                    select(kind);
                    edit({
                      id: newId(),
                      kind,
                      name: "",
                      detail: "",
                      voice: kind === "Voices" ? "female" : undefined,
                      preferred: kind !== "Products" && !entries.some((e) => e.kind === kind),
                    });
                  }}
                >
                  ＋ Add
                </button>
              </header>
              <p>{hints[kind]}</p>
              {found.length > 0 && (
                <strong>
                  All {kind.toLowerCase()} <small>{found.length}</small>
                </strong>
              )}
              {found.map((entry) => (
                <div className="bkRow" key={entry.id}>
                  <button onClick={() => edit(entry)}>
                    {entry.photo ? <BlobImg id={entry.photo} alt="" /> : <Icon name={kind} />}
                    <span>
                      <b>{entry.name}</b>
                      <small>
                        {entry.voice ? (entry.voice === "male" ? "Male voice" : "Female voice") : entry.detail}
                      </small>
                    </span>
                    {entry.preferred && <em>Default</em>}
                    <i>›</i>
                  </button>
                  {kind === "Products" && (
                    <button
                      onClick={() => {
                        draft.current = { ...blank, subject: entry.name, detail: entry.detail, photo: entry.photo };
                        go("studio");
                      }}
                    >
                      Create ad
                    </button>
                  )}
                </div>
              ))}
              {!found.length && (
                <div className="bkEmpty">
                  <Icon name={kind} />
                  No {kind.toLowerCase()} yet
                </div>
              )}
            </section>
          );
        })}
        {filter &&
          !entries.some((e) => [e.kind, e.name, e.detail, e.voice].join(" ").toLowerCase().includes(filter)) && (
            <p>
              No matches. <button onClick={() => search("")}>Clear search</button>
            </p>
          )}
        {!filter && (
          <section id="bkIdentity">
            <header>
              <h2>Identity</h2>
            </header>
            <p>Changes save automatically and apply to new ads.</p>
            {children}
          </section>
        )}
      </div>
      {editor && <EntryForm initial={editor} close={() => edit(undefined)} />}
    </div>
  );
}
