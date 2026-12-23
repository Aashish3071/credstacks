"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as api from "@/lib/studio/api";
import { posterOf, shrink } from "@/lib/studio/media";
import { deleteItem, getBlob, getBrand, keepsWork, listItems, newId, saveBlob, saveBrand, saveItem, tidy, type Brand, type Item } from "@/lib/studio/store";
import { Mark } from "@/components/Chrome";
import { BrandPage } from "./BrandPage";
import { Create } from "./Create";
import { Editor } from "./Editor";
import { KeysPage } from "./KeysPage";
import { Library } from "./Library";

export const noBrand: Brand = { name: "", type: "", main: "#121212", on: "#ffffff", font: "sans", logo: null, photos: [] };

type Ctx = {
  items: Item[];
  brand: Brand;
  keys: api.Keys;
  setKeys: (k: api.Keys) => void;
  setBrand: (b: Brand) => void;
  add: (made: Omit<Item, "id" | "created" | "updated">) => Promise<Item>;
  patch: (id: string, change: Partial<Item>) => Promise<void>;
  remove: (item: Item) => Promise<void>;
  retry: (item: Item) => void;
  say: (text: string, undo?: () => void) => void;
};
const StudioCtx = createContext<Ctx>(null!);
export const useStudio = () => useContext(StudioCtx);
export const go = (to: string) => {
  location.hash = to;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");

export function Studio() {
  const [ready, setReady] = useState(false);
  const [keeps, setKeeps] = useState(true);
  const [items, setItems] = useState<Item[]>([]);
  const [brand, setBrandState] = useState<Brand>(noBrand);
  const [keys, setKeys] = useState<api.Keys>({ freemodel: false, fal: false });
  const [route, setRoute] = useState("library");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const live = useRef(new Map<string, Item>());
  const main = useRef<HTMLElement>(null);

  const show = () => setItems([...live.current.values()].sort((a, b) => b.created - a.created));
  const say = useCallback((text: string, undo?: () => void) => setToast({ text, undo }), []);

  const patch = useCallback(async (id: string, change: Partial<Item>) => {
    const was = live.current.get(id);
    // Deleted while it was still being made.
    if (!was) return;
    const next = { ...was, ...change, updated: Date.now() };
    live.current.set(id, next);
    show();
    await saveItem(next);
  }, []);

  const make = useCallback(
    async (item: Item) => {
      const { ask } = item;
      if (!ask) return;
      const { id } = item;
      const current = () => live.current.get(id);
      try {
        await patch(id, { status: "working", error: undefined });
        const photo = ask.photo ? await getBlob(ask.photo) : null;
        if (item.kind === "image") {
          const made = await api.makeImage(ask.provider, ask.brief, photo ? await shrink(photo, 1600) : null);
          if (!current()) return;
          const blob = await saveBlob(await shrink(made));
          await patch(id, { status: "ready", doc: { ...current()!.doc, media: { blob, kind: "image" } } });
        } else {
          let job = item.job;
          if (!job) {
            if (!photo) throw new Error("The photo for this video is missing.");
            job = await api.startVideo(ask.provider, ask.brief, await shrink(photo, 1280, 9 / 16));
            await patch(id, { job });
          }
          let misses = 0;
          for (const began = Date.now(); ; await wait(10_000)) {
            if (!current()) return;
            if (Date.now() - began > 20 * 60_000) throw new Error("This is taking much longer than usual. Try again to keep checking. You won't pay twice.");
            let state;
            try {
              state = await api.videoState(ask.provider, job);
              misses = 0;
            } catch (err) {
              if (++misses < 5) continue;
              throw err;
            }
            if (state.status === "failed") {
              // The job is over, so trying again has to start a new one.
              await patch(id, { job: undefined });
              throw new Error(state.error || "The AI service couldn't make this video.");
            }
            if (state.status === "ready") break;
          }
          const clip = await api.videoFile(ask.provider, job);
          const poster = await saveBlob(await posterOf(clip));
          const blob = await saveBlob(clip);
          if (!current()) return;
          await patch(id, { status: "ready", job: undefined, doc: { ...current()!.doc, media: { blob, kind: "video", poster } } });
        }
        say(`“${item.name}” is ready.`);
      } catch (err) {
        await patch(id, { status: "failed", error: message(err) }).catch(() => {});
      }
    },
    [patch, say],
  );

  useEffect(() => {
    let gone = false;
    (async () => {
      const [saved, mine, kept] = await Promise.all([listItems(), getBrand(), keepsWork()]);
      if (gone) return;
      for (const i of saved) live.current.set(i.id, i);
      if (mine) setBrandState(mine);
      setKeeps(kept);
      show();
      setReady(true);
      tidy(saved, mine).catch(() => {});
      for (const i of saved) {
        if (i.status !== "working") continue;
        if (i.job) make(i);
        else patch(i.id, { status: "failed", error: "The studio was closed before this finished." });
      }
    })().catch((err) => {
      setReady(true);
      say(message(err));
    });
    api.getKeys().then((k) => !gone && setKeys(k)).catch(() => {});
    return () => {
      gone = true;
    };
  }, [make, patch, say]);

  useEffect(() => {
    const read = () => {
      setRoute(location.hash.slice(1) || "library");
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    };
    setRoute(location.hash.slice(1) || "library");
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 8000 : 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const ctx = useMemo<Ctx>(
    () => ({
      items,
      brand,
      keys,
      setKeys,
      setBrand: (b) => {
        setBrandState(b);
        saveBrand(b).catch((err) => say(message(err)));
      },
      add: async (made) => {
        const now = Date.now();
        const item: Item = { ...made, id: newId(), created: now, updated: now };
        await saveItem(item);
        live.current.set(item.id, item);
        show();
        if (item.status === "working") make(item);
        return item;
      },
      patch,
      remove: async (item) => {
        live.current.delete(item.id);
        show();
        await deleteItem(item.id);
        say(`Deleted “${item.name}”.`, async () => {
          // An ad deleted while it was being made has nothing left to wait for.
          const back: Item = item.status === "working" && !item.job ? { ...item, status: "failed", error: "This was deleted before it finished." } : item;
          live.current.set(back.id, back);
          show();
          await saveItem(back);
          if (back.status === "working") make(back);
        });
      },
      retry: (item) => void make(item),
      say,
    }),
    [items, brand, keys, patch, make, say],
  );

  const editing = route.startsWith("edit-") ? items.find((i) => i.id === route.slice(5)) : undefined;
  const page = editing?.status === "ready" ? "edit" : ["new", "brand", "keys"].includes(route) ? route : "library";
  const tab = (to: string, label: string) => (
    <a href={`#${to}`} aria-current={page === to ? "page" : undefined}>{label}</a>
  );

  return (
    <StudioCtx.Provider value={ctx}>
      <div className="studio" data-page={page}>
        <header className="bar">
          <a className="logo" href="#library"><Mark /><span>Credstacks</span></a>
          <nav aria-label="Studio">
            {tab("library", "Library")}
            {tab("brand", "Brand")}
            {tab("keys", "AI keys")}
          </nav>
          <a className="btn blue" href="#new">New ad</a>
        </header>
        <main ref={main} tabIndex={-1}>
          {!keeps && <p className="notice">This browser won’t let the studio save your work. Download anything you want to keep before you close this page.</p>}
          {!ready ? <p className="opening">Opening your studio…</p>
            : page === "edit" ? <Editor key={editing!.id} item={editing!} />
            : page === "new" ? <Create />
            : page === "brand" ? <BrandPage />
            : page === "keys" ? <KeysPage />
            : <Library />}
        </main>
        <div className="toast" role="status">
          {toast && (
            <p>
              {toast.text}
              {toast.undo && <button type="button" onClick={() => { toast.undo!(); setToast(null); }}>Undo</button>}
            </p>
          )}
        </div>
      </div>
    </StudioCtx.Provider>
  );
}
