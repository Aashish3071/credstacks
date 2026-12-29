"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { currentPerson, deleteAccount, sendConfirmation, signOut, type Person } from "@/lib/studio/account";
import * as api from "@/lib/studio/api";
import type { Pack } from "@/lib/studio/recipes";
import { forgetPictures, posterOf, shrink } from "@/lib/studio/media";
import { bringLocalWork, deleteItem, forgetCache, getBlob, getBrand, keepsWork, listItems, localWork, newId, openAccount, saveBlob, saveBrand, saveItem, thisBrowser, tidy, type Brand, type Item } from "@/lib/studio/store";
import { AccountForm } from "@/components/AccountForm";
import { Mark } from "@/components/Chrome";
import { rememberSignedIn } from "@/components/NavAccount";
import { BrandPage } from "./BrandPage";
import { Workspace as StudioHome } from "./Workspace";
import { Conversation } from "./Conversation";
import { Create, type Draft } from "./Create";
import { Editor } from "./Editor";
import { AccountPage, PlanPage } from "./PlanPage";
import { Library } from "./Library";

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
          const made = await api.makeImage(ask.brief, photo ? await shrink(photo, 1600) : null);
          if (!current()) return;
          const blob = await saveBlob(await shrink(made));
          await patch(id, { status: "ready", doc: { ...current()!.doc, media: { blob, kind: "image" } } });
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
  const page = editing?.status === "ready" ? "edit" : route === "identity" ? "brand" : route === "keys" ? "plan" : ["library", "brand", "plan", "account"].includes(route) ? route : route.startsWith("edit-") ? "library" : "studio";
  const tab = (to: string, label: string, icon: string) => (
    <a title={label} href={`#${to}`} aria-current={page === to ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg><span>{label}</span></a>
  );

  return (
    <StudioCtx.Provider value={ctx}>
      <div className="studio" data-page={page === "brand" ? "kit" : page}>
        <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
        <header className="bar">
          <a className="logo" href="#studio"><Mark />Credstacks</a>
          <nav aria-label="Studio">
            {tab("studio", "Home", "M3 10 12 3l9 7v11h-6v-7H9v7H3z")}
            {tab("library", "My ads", "M4 4h7v9H4zM13.5 4H20v5h-6.5zM13.5 11.5H20V20h-6.5zM4 15.5h7V20H4z")}
            {tab("brand", "Brand kit", "M12 3a9 9 0 1 0 0 18c2 0 1-3 3-3h3a3 3 0 0 0 3-3c0-7-4-12-9-12zM8 10h.01M12 7.5h.01M16 10h.01")}
            <a title="Free testing" aria-label="Test ads for free" href="/studio/free-test"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8" /></svg><span className="fullTest">Free testing</span><span className="shortTest">Test</span></a>
            {tab("plan", "Plan", "M3 6h18v12H3zM3 10h18M7 14.5h4")}
          </nav>
          <a title="Account" aria-label="Account" className="me" href="#account" aria-current={page === "account" ? "page" : undefined}>
            <i aria-hidden="true">{(person?.email ?? brand.name ?? "").charAt(0).toUpperCase() || "C"}</i><span>Account</span>
          </a>
        </header>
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
            : page === "edit" ? <Editor key={editing!.id} item={editing!} />
            : page === "library" ? <Library />
            : page === "brand" ? <BrandPage key={route} identity={route === "identity"} />
            : page === "plan" ? <PlanPage />
            : page === "account" ? <AccountPage email={person?.email} onLeave={leave} onErase={erase} />
            : route === "static" || route === "motion" ? <Create key={route} motion={route === "motion"} />
            : route === "video" || route === "ugc" || route === "boards" || route.startsWith("board-")
              ? <Conversation key={route} account={!!person} route={route} />
              : <StudioHome account={!!person} />}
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
