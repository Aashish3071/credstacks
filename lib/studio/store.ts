// Where the studio keeps its work: the person's account when they are signed in, otherwise this
// browser. Every screen goes through the functions at the end of this file and doesn't know which it is.
import { upload } from "@vercel/blob/client";
import type { ProviderId } from "./providers";
import type { Brief, Kind } from "./recipes";
import type { Doc, Font, Size } from "./doc";

export type Item = {
  id: string;
  name: string;
  kind: Kind;
  status: "ready" | "working" | "failed";
  error?: string;
  // How an AI ad was asked for, kept so it can be tried again.
  // provider is only on ads asked for before Credstacks made every ad with its own keys.
  ask?: { provider?: ProviderId; brief: Brief; logo?:string|null; photo: string | null };
  job?: string;
  // The browser that is making it, so another device doesn't take over.
  maker?: string;
  // Ads made by the engine on the server: which pack, and the photo it started from.
  pack?: string;
  project?: string;
  costs?: number[]; failedShots?: number[];
  from?: string;
  series?: string;
  parentId?: string;
  // Something the person should look at before using the ad.
  note?: string;
  // Which AI service made it, and what the automatic check found.
  made?: { by: string; check: string };
  doc: Doc;
  size: Size;
  created: number;
  updated: number;
};

export type BrandEntry = {
  id: string;
  kind: "Products" | "Avatars" | "Voices";
  name: string;
  detail: string;
  photo?: string;
  voice?: "male" | "female";
  preferred?: boolean;
};

export type Brand = {
  entries?: BrandEntry[];
  website?: string;
  description?: string;
  name: string;
  type: string;
  main: string;
  on: string;
  font: Font;
  logo: string | null;
  logoColor?: string;
  photos: string[];
};

type Place = {
  keeps(): Promise<boolean>;
  items(): Promise<Item[]>;
  saveItem(item: Item): Promise<void>;
  deleteItem(id: string): Promise<void>;
  brand(): Promise<Brand | undefined>;
  saveBrand(brand: Brand): Promise<void>;
  blob(id: string): Promise<Blob | undefined>;
  saveBlob(id: string, blob: Blob): Promise<void>;
  // Removes files that no ad and no brand uses any more.
  tidy(used: Set<string>): Promise<void>;
};

const NAMES = ["items", "blobs", "kv"] as const;
type Shelf = (typeof NAMES)[number];

// One IndexedDB database.
function browser(name: string): Place & { clear(): Promise<void> } {
  let open: Promise<IDBDatabase | null> | null = null;
  const memory: Record<Shelf, Map<string, unknown>> = { items: new Map(), blobs: new Map(), kv: new Map() };
  const db = () =>
    (open ??= new Promise((done) => {
      try {
        const req = indexedDB.open(name, 1);
        req.onupgradeneeded = () => NAMES.forEach((n) => req.result.createObjectStore(n));
        req.onsuccess = () => done(req.result);
        // Private windows can refuse storage. The studio still works, but forgets when the page closes.
        req.onerror = req.onblocked = () => done(null);
      } catch {
        done(null);
      }
    }));
  async function run<T>(shelf: Shelf, mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const d = (await db())!;
    return new Promise((done, fail) => {
      const tx = d.transaction(shelf, mode);
      const req = act(tx.objectStore(shelf));
      tx.oncomplete = () => done(req.result);
      tx.onerror = tx.onabort = () =>
        fail(new Error(tx.error?.name === "QuotaExceededError" ? "This browser is out of storage space. Delete some ads and try again." : "This browser couldn't save that."));
    });
  }
  const put = async (s: Shelf, key: string, value: unknown) => {
    if (await db()) await run(s, "readwrite", (o) => o.put(value, key));
    else memory[s].set(key, value);
  };
  const get = async <T>(s: Shelf, key: string) => ((await db()) ? await run(s, "readonly", (o) => o.get(key)) : memory[s].get(key)) as T | undefined;
  const drop = async (s: Shelf, key: string) => {
    if (await db()) await run(s, "readwrite", (o) => o.delete(key));
    else memory[s].delete(key);
  };
  return {
    keeps: async () => !!(await db()),
    items: async () => ((await db()) ? await run("items", "readonly", (o) => o.getAll()) : [...memory.items.values()]) as Item[],
    saveItem: (item) => put("items", item.id, item),
    deleteItem: (id) => drop("items", id),
    brand: () => get<Brand>("kv", "brand"),
    saveBrand: (b) => put("kv", "brand", b),
    blob: (id) => get<Blob>("blobs", id),
    saveBlob: (id, b) => put("blobs", id, b),
    // Only this browser writes here, and it tidies before anything new is made.
    async tidy(used) {
      if (!(await db())) return;
      const all = (await run("blobs", "readonly", (o) => o.getAllKeys())) as string[];
      await Promise.all(all.filter((id) => !used.has(id)).map((id) => drop("blobs", id)));
    },
    async clear() {
      for (const n of NAMES) {
        if (await db()) await run(n, "readwrite", (o) => o.clear());
        else memory[n].clear();
      }
    },
  };
}

const local = browser("credstacks-studio");
// Copies of the account's files, so photos and clips aren't downloaded again on every visit. Emptied on sign-out.
const cache = browser("credstacks-cache");

function account(user: string): Place {
  async function ask(path: string, method = "GET", body?: object) {
    const res = await fetch(`/api/studio/${path}`, { method, ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) }).catch(() => {
      throw new Error("Couldn’t reach Credstacks. Check your connection and try again.");
    });
    if (res.ok) return res;
    const said = await res.json().catch(() => null);
    throw new Error(said?.error ?? "Something went wrong. Please try again.");
  }
  return {
    keeps: async () => true,
    items: async () => (await ask("items")).json(),
    saveItem: async (item) => void (await ask("items", "PUT", item)),
    deleteItem: async (id) => void (await ask(`items?id=${id}`, "DELETE")),
    brand: async () => (await (await ask("brand")).json()) ?? undefined,
    saveBrand: async (brand) => void (await ask("brand", "PUT", brand)),
    async blob(id) {
      const near = await cache.blob(id).catch(() => undefined);
      if (near) return near;
      const res = await fetch(`/api/studio/files?id=${id}`);
      if (res.status === 404) return undefined;
      if (!res.ok) throw new Error("A file from your account didn’t load. Please try again.");
      const blob = await res.blob();
      cache.saveBlob(id, blob).catch(() => {});
      return blob;
    },
    async saveBlob(id, blob) {
      try {
        await upload(`studio/${user}/${id}`, blob, { access: "private", handleUploadUrl: "/api/studio/files", contentType: blob.type });
      } catch (err) {
        console.error(err);
        throw new Error("Couldn’t save that file to your account. Please try again.");
      }
      cache.saveBlob(id, blob).catch(() => {});
    },
    // The server works out which files are unused, because it sees every device's ads.
    tidy: async () => void (await ask("files", "DELETE")),
  };
}

let place: Place = local;
export function openAccount(user: string | null) {
  place = user ? account(user) : local;
}
export const forgetCache = () => cache.clear();

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const keepsWork = () => place.keeps();
export const listItems = async () => (await place.items()).map(item=>
  item.ask?.brief.complete && item.kind==="image" && item.doc.fullArtwork===undefined
    ? {...item,doc:{...item.doc,fullArtwork:true}} : item);
export const saveItem = (item: Item) => place.saveItem(item);
export const deleteItem = (id: string) => place.deleteItem(id);
export const getBrand = () => place.brand();
// Serialize rapid identity changes so an older response cannot overwrite a newer edit.
let saving = Promise.resolve();
export function saveBrand(brand: Brand) {
  const target = place;
  const next = saving.then(() => {
    if (target !== place) throw new Error("Account changed. Reopen Brand to check your changes.");
    return target.saveBrand(brand);
  });
  saving = next.catch(() => {});
  return next;
}
export const getBlob = (id: string) => place.blob(id);
export async function saveBlob(blob: Blob) {
  const id = newId();
  await place.saveBlob(id, blob);
  return id;
}

const filesOf = (items: Item[], brand: Brand | undefined) =>
  new Set([brand?.logo, ...(brand?.entries ?? []).map(e => e.photo), ...(brand?.photos ?? []), ...items.flatMap((i) => [i.doc.media?.blob, i.doc.media?.poster, i.doc.logo, i.ask?.photo, i.ask?.logo, i.from, i.doc.presenterPhoto, i.doc.heldPhoto, i.doc.music, ...(i.doc.shots ?? []).flatMap(s => [s.blob, s.voice])])].filter((b): b is string => !!b));

// Runs when the studio opens, so undo after delete still works.
export const tidy = (items: Item[], brand: Brand | undefined) => place.tidy(filesOf(items, brand));

export const localWork = async () => (await local.items()).length;

// Copies ads made before signing in into the account, then clears them from this browser. Safe to run again if it
// stops halfway: nothing is cleared until everything is copied, and what was already copied is skipped.
export async function bringLocalWork(hasBrand: boolean) {
  const [items, brand] = await Promise.all([local.items(), local.brand()]);
  const there = new Set((await place.items()).map((i) => i.id));
  const moving = items.filter((i) => !there.has(i.id));
  for (const id of filesOf(moving, hasBrand ? undefined : brand)) {
    const blob = await local.blob(id);
    if (blob && !(await place.blob(id))) await place.saveBlob(id, blob);
  }
  for (const i of moving) await place.saveItem(i);
  if (brand && !hasBrand) await place.saveBrand(brand);
  await local.clear();
}

let me = "";
export function thisBrowser() {
  try {
    me ||= localStorage.getItem("credstacks-browser") ?? "";
    if (!me) localStorage.setItem("credstacks-browser", (me = newId()));
  } catch {
    me ||= newId();
  }
  return me;
}
