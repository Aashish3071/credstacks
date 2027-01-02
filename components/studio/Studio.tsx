"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { currentPerson, deleteAccount, sendConfirmation, signOut, type Person } from "@/lib/studio/account";
import * as api from "@/lib/studio/api";
import type { Doc } from "@/lib/studio/doc";
import type { Pack } from "@/lib/studio/recipes";
import { positionMark } from "@/lib/studio/markPlacement";
import { reviewDesign } from "@/lib/studio/review";
import { place } from "@/lib/studio/variation";
import { loadFonts } from "@/lib/studio/draw";
import { pictureOf, openPicture, forgetPictures, posterOf, shrink } from "@/lib/studio/media";
import { bringLocalWork, deleteItem, forgetCache, getBlob, getBrand, keepsWork, listItems, localWork, newId, openAccount, saveBlob, saveBrand, saveItem, thisBrowser, tidy, type Brand, type Item } from "@/lib/studio/store";
import { AccountForm } from "@/components/AccountForm";
import { Mark } from "@/components/Chrome";
import { rememberSignedIn } from "@/components/NavAccount";
import { SymbolIcon } from "./Symbol";
import { Workspace as StudioHome } from "./Workspace";
import { StoryboardPage } from "./StoryboardPage";
import type { Draft } from "./Create";
import { Editor } from "./Editor";
import { VideoTimeline } from "./VideoTimeline";
import { AccountPage, PlanPage } from "./PlanPage";
import { Library } from "./Library";
import { BrandPage } from "./BrandPage";

export const noBrand: Brand = { name: "", type: "", main: "#121212", on: "#ffffff", font: "sans", logo: null, photos: [] };

type Ctx = {
  items: Item[];
  brand: Brand;
  setBrand: (b: Brand) => void;
  add: (made: Omit<Item, "id" | "created" | "updated">) => Promise<Item>;
  patch: (id: string, change: Partial<Item>) => Promise<void>;
  remove: (item: Item) => Promise<void>;
  retry: (item: Item) => void;
  // Null when ads are kept in this browser, because the engine needs an account.
  left: api.Left | null;
  replaceShot: (item: Item, index: number) => Promise<void>;
  addPack: (pack: Pack, request?: string) => Promise<Item[]>;
  say: (text: string, undo?: () => void) => void;
  // What is filled in on the studio page, kept while the person looks at another page.
  draft: RefObject<Draft | null>;
};
const StudioCtx = createContext<Ctx>(null!);
export const useStudio = () => useContext(StudioCtx);
export const go = (to: string) => {
  location.hash = to;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");

// Shows sign-in when accounts are on, and starts the studio afresh when the person changes.
export function Studio({ accounts, mail }: { accounts: boolean; mail: boolean }) {
  const [person, setPersonState] = useState<Person | null | undefined>(accounts ? undefined : null);
  const [problem, setProblem] = useState("");
  const setPerson = useCallback((p: Person | null) => {
    rememberSignedIn(!!p);
    openAccount(p?.id ?? null);
    setPersonState(p);
  }, []);
  useEffect(() => {
    if (accounts) currentPerson().then(setPerson, (err) => setProblem(message(err)));
  }, [accounts, setPerson]);
  if (accounts && !person) {
    return (
      <div className="gate">
        <a className="logo" href="/"><Mark />Credstacks</a>
        <main>{problem ? <p role="alert">{problem}</p> : person === undefined ? <p>Opening your studio…</p> : <AccountForm mail={mail} onEnter={setPerson} />}</main>
      </div>
    );
  }
  return <Workspace key={person?.id ?? "local"} person={person ?? null} onLeave={() => setPerson(null)} />;
}

function Workspace({ person, onLeave }: { person: Person | null; onLeave: () => void }) {
  const [ready, setReady] = useState(false);
  const [keeps, setKeeps] = useState(true);
  const [items, setItems] = useState<Item[]>([]);
  const [brand, setBrandState] = useState<Brand>(noBrand);

  const [route, setRoute] = useState("studio");
  const [left, setLeft] = useState<api.Left | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [bringing, setBringing] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const live = useRef(new Map<string, Item>());
  const main = useRef<HTMLElement>(null);
  const draft = useRef<Draft | null>(null);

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
        await patch(id, { status: "working", error: undefined, maker: thisBrowser() });
        const photo = ask.photo ? await getBlob(ask.photo) : null;
        if (item.kind === "image") {
          if (ask.photo && !photo) throw new Error("The reference photo is missing. Add it again before generating.");
          const logo=ask.logo ? await getBlob(ask.logo) : null;
          if(ask.brief.complete?.logo && !logo) throw new Error("Your logo is missing. Add it again before generating.");
          const editing=!!ask.brief.complete?.edit;
          const artwork=editing && item.from ? await getBlob(item.from) : null;
          if(editing && !artwork) throw new Error("The original artwork is missing. Reopen the ad.");
          const layer=ask.brief.complete?.exactLogo ? await pictureOf(item.doc.logo) : null;
          if(ask.brief.complete?.exactLogo && !layer) throw Error("Your original logo is missing. Add it again.");
          const made = await api.makeImage(ask.brief, photo ? await shrink(photo, editing ? 1024 : 1600) : null,logo,artwork);
          if (!current()) return;
          const file = ask.brief.complete ? made.file : await shrink(made.file);
          const blob = await saveBlob(file);
          if (!current()) return;
          let doc:Doc = item.doc;
          if (photo && doc.art?.integrated) {
            doc={...doc,art:{...doc.art,regions:made.regions,guard:doc.art.autoReview}};
          }
          if(layer) {
            try { doc=positionMark({...doc,media:{blob,kind:"image"}},item.size,await openPicture(file),layer,made.markRegions); }
            catch { say("Check logo position in the editor."); }
          }
          if (doc.art?.autoReview) {
            try {
              const [media,logo] = await Promise.all([openPicture(file),pictureOf(doc.logo),loadFonts()]);
              const recent = [...live.current.values()].filter(i=>i.id!==id && i.doc.art && i.status!=="failed" &&
                i.ask?.brief.subject===ask.brief.subject).sort((a,b)=>b.created-a.created).slice(0,5);
              doc = reviewDesign(doc,item.size,{media,logo},ask.brief.art?.intent.style,recent.map(i=>place(i.doc.art!)));
            } catch {
              // A review failure must never turn a paid, completed image into a retry.
              if(doc.art) doc={...doc,art:{...doc.art,reviewWarning:"Automatic review unavailable. Check text, logo and crop before export."}};
            }
          }
          await patch(id, { status: "ready", note: made.unchecked ? "Not checked automatically. Compare it with your photo before you use it." : undefined, doc: { ...doc, media: { blob, kind: "image" } } });
        } else {
          let job = item.job;
          if (!job) {
            if (!photo) throw new Error("The photo for this video is missing.");
            job = await api.startVideo(ask.brief, await shrink(photo, 1600), item.doc.main);
            await patch(id, { job });
          }
          let misses = 0;
          for (const began = Date.now(); ; await wait(10_000)) {
            if (!current()) return;
            if (Date.now() - began > 20 * 60_000) throw new Error("This is taking much longer than usual. Try again to keep checking. You won't pay twice.");
            let state;
            try {
              state = await api.videoState(job);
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
          const clip = await api.videoFile(job);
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
        if (i.status !== "working" || i.pack) continue;
        // Another device is making this one. Leave it alone unless that device has clearly stopped.
        if (i.maker && i.maker !== thisBrowser() && Date.now() - i.updated < 30 * 60_000) continue;
        if (i.job) make(i);
        else patch(i.id, { status: "failed", error: "The studio was closed before this finished." });
      }
    })().catch((err) => {
      setReady(true);
      say(message(err));
    });
    if (person) api.packNews([]).then((n) => !gone && setLeft(n.left)).catch(() => {});
    if (person) localWork().then((n) => !gone && setWaiting(n)).catch(() => {});
    return () => {
      gone = true;
    };
  }, [make, patch, say, person]);

  // Asks the engine for news while it is making something. Asking also restarts work that has stopped.
  const making = items.filter((i) => i.pack && (i.status === "working" ||
    (i.status === "failed" && i.failedShots && i.doc.shots?.some((s,n)=>!s.blob && !i.failedShots?.includes(n))))).map((i) => i.id).join(",");
  useEffect(() => {
    if (!person || !making) return;
    let gone = false;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      const news = await api.packNews(making.split(",")).catch(() => null);
      if (!news || gone) return;
      setLeft(news.left);
      const there = new Map(news.items.map((i) => [i.id, i]));
      for (const id of making.split(",")) {
        const next = there.get(id);
        const was = live.current.get(id);
        // Deleted here or on another device.
        if (!was) continue;
        if (!next) live.current.delete(id);
        else if (next.updated > was.updated) {
          live.current.set(id, next);
          if (next.status === "ready") say(`“${next.name}” is ready.`);
        }
      }
      show();
    };
    const t = setInterval(look, 5000);
    look();
    return () => {
      gone = true;
      clearInterval(t);
    };
  }, [person, making, say]);

  // Picks up changes made on another device when the person comes back to this tab.
  useEffect(() => {
    if (!person) return;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      const before = new Set(live.current.keys());
      const saved = await listItems().catch(() => null);
      if (!saved) return;
      const there = new Set(saved.map((i) => i.id));
      for (const i of saved) {
        const mine = live.current.get(i.id);
        if (mine ? i.updated > mine.updated : !before.has(i.id)) live.current.set(i.id, i);
      }
      for (const id of before) if (!there.has(id) && live.current.get(id)?.status !== "working") live.current.delete(id);
      show();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [person]);

  async function bring() {
    setBringing(true);
    try {
      await bringLocalWork(!!(brand.name || brand.photos.length || brand.entries?.length || brand.website || brand.logo));
      for (const i of await listItems()) if (!live.current.has(i.id)) live.current.set(i.id, i);
      const mine = await getBrand();
      if (mine) setBrandState(mine);
      show();
      setWaiting(0);
      say("Your earlier ads are now in your account.");
    } catch (err) {
      say(message(err));
    }
    setBringing(false);
  }
  async function sendAgain() {
    setSending(true);
    await sendConfirmation(person!.email).then(() => say(`Sent to ${person!.email}. It can take a minute to arrive.`), (err) => say(message(err)));
    setSending(false);
  }
  async function leave() {
    try {
      // Saved copies must not stay behind for the next person on this computer.
      await forgetCache();
      await signOut();
      forgetPictures();
      go("studio");
      onLeave();
    } catch (err) {
      say(message(err));
    }
  }
  // Errors go to the form that asked, next to the password.
  async function erase(password: string) {
    await deleteAccount(password);
    await forgetCache().catch(() => {});
    forgetPictures();
    rememberSignedIn(false);
    location.assign("/");
  }

  // The link in the confirmation email opens the studio with how it went.
  useEffect(() => {
    const asked = new URLSearchParams(location.search);
    if (!asked.has("confirmed")) return;
    say(asked.has("error") ? "That link has expired or doesn’t work. Send a new one from the note above." : "Your email is confirmed.");
    history.replaceState(null, "", location.pathname + location.hash);
  }, [say]);

  useEffect(() => {
    const read = () => {
      setRoute(location.hash.slice(1) || "studio");
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    };
    setRoute(location.hash.slice(1) || "studio");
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
      replaceShot: async (item, index) => {
        const [next] = await api.replaceShot(item, index);
        live.current.set(next.id, next);
        show();
      },
      retry: (item) => {
        if (!item.pack) return void make(item);
        api.makeAgain(item.id, item.costs && item.failedShots?.reduce((sum, n) => sum + item.costs![n], 0)).then(([next]) => {
          live.current.set(next.id, next);
          show();
        }).catch((err) => say(message(err)));
      },
      left,
      addPack: async (pack, request) => {
        const created = await api.startPack(pack, request);
        for (const i of created) live.current.set(i.id, i);
        show();
        return created;
      },
      say,
      draft,
    }),
    [items, brand, left, patch, make, say],
  );

  const editing = route.startsWith("edit-") ? items.find((i) => i.id === route.slice(5)) : undefined;
  const page = editing?.status === "ready" ? "edit" : route === "keys" ? "plan" : ["brand","brand-look","avatars"].includes(route) ? "brand" : ["library","plan","account"].includes(route) ? route : route === "boards" || route.startsWith("edit-") ? "library" : route.startsWith("board-") ? "board" : "studio";
  return (
    <StudioCtx.Provider value={ctx}>
      <div className="studio unified" data-page={page}>
        <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
        {page !== "edit" && <header className="csTop">
          <a className="csLogo" aria-label="Credstacks Studio" href="#studio"><svg viewBox="0 0 48 30" aria-hidden="true" fill="currentColor"><path d="M21 1h27l-6 8H15zM13 11h27l-6 8H7zM6 21h26l-6 8H0z"/></svg><span>Credstacks</span></a>
          <nav aria-label="Studio">
            <a href="#studio" aria-current={page==="studio"||page==="board"?"page":undefined}>Studio</a>
            <a href="#library" aria-current={page==="library"?"page":undefined}>My ads</a>
            <a href="#brand" aria-current={page==="brand"?"page":undefined}>Brand</a>
          </nav>
          <a href="#plan" className="csCredits" aria-label="View plan and credits" title="View plan"><SymbolIcon name="coins"/>{left ? <><span className="csBalance">{left.credit>=100000 ? "Unlimited" : left.credit}</span><span> {left.credit===1?"credit":"credits"}</span></> : "Plan"}</a>
          <a className="csAccount" aria-label="Account" href="#account">{person?.email?.charAt(0).toUpperCase() || "C"}</a>
        </header>}
        <main id="main" ref={main} tabIndex={-1}>
          {!keeps && <p className="notice">This browser won’t let the studio save your work. Download anything you want to keep before you close this page.</p>}
          {person && left?.confirm && (
            <p className="notice">
              Confirm your email to use AI pictures and clips. Open the link we sent to {person.email}, or ask for a new one.
              <button type="button" className="link" disabled={sending} onClick={sendAgain}>{sending ? "Sending…" : "Send a new link"}</button>
            </p>
          )}
          {waiting > 0 && ready && (page === "library" || page === "studio") && (
            <p className="notice">
              {waiting === 1 ? "1 ad was" : `${waiting} ads were`} made in this browser before you signed in.
              <button type="button" className="link" disabled={bringing} onClick={bring}>{bringing ? "Adding…" : "Add to my account"}</button>
            </p>
          )}
          {!ready ? <p className="opening">Opening your studio…</p>
            : page === "edit" ? (editing!.doc.shots?.length && !editing!.doc.importedDemo ? <VideoTimeline key={editing!.id} item={editing!}/> : <Editor key={editing!.id} item={editing!} />)
            : page === "library" ? <Library key={route} account={!!person} initial={route === "boards" ? "board" : "all"} />
            : page === "brand" ? <BrandPage tab={route} />
            : page === "plan" ? <PlanPage />
            : page === "account" ? <AccountPage email={person?.email} onLeave={leave} onErase={erase} />
            : page === "board" ? <StoryboardPage key={route} account={!!person} id={route.slice(6)} />
              : <StudioHome key={route} route={route} account={!!person} />}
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
