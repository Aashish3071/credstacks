// Where the studio keeps its work: the person's Supabase account when they are signed in, otherwise this
// browser. Every screen goes through the functions at the end of this file and doesn't know which it is.
import { supabase } from "./account";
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
  ask?: { provider: ProviderId; brief: Brief; photo: string | null };
  job?: string;
  // The browser that is making it, so another device doesn't take over.
  maker?: string;
  doc: Doc;
  size: Size;
  created: number;
  updated: number;
};

export type Brand = {
  name: string;
  type: string;
  main: string;
  on: string;
  font: Font;
  logo: string | null;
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
  // Files added more than a day ago, so one still being used by an unsaved ad is never removed.
  oldBlobs(): Promise<string[]>;
  deleteBlobs(ids: string[]): Promise<void>;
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
    oldBlobs: async () => ((await db()) ? ((await run("blobs", "readonly", (o) => o.getAllKeys())) as string[]) : []),
    deleteBlobs: async (ids) => void (await Promise.all(ids.map((id) => drop("blobs", id)))),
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
  const failed = (what: string, error: { message: string }): never => {
    console.error(`${what}:`, error.message);
    throw new Error(`Couldn’t ${what}. Check your connection and try again.`);
  };
  const files = async () => (await supabase()).storage.from("studio");
  const path = (id: string) => `${user}/${id}`;
  const now = () => new Date().toISOString();
  return {
    keeps: async () => true,
    async items() {
      const all: Item[] = [];
      for (;;) {
        const { data, error } = await (await supabase()).from("studio_items").select("data").eq("user_id", user).order("id").range(all.length, all.length + 499);
        if (error) return failed("open your library", error);
        all.push(...data.map((r) => r.data as Item));
        if (data.length < 500) return all;
      }
    },
    async saveItem(item) {
      const { error } = await (await supabase()).from("studio_items").upsert({ user_id: user, id: item.id, data: item, updated_at: now() });
      if (error) failed("save your ad", error);
    },
    async deleteItem(id) {
      const { error } = await (await supabase()).from("studio_items").delete().eq("user_id", user).eq("id", id);
      if (error) failed("delete that ad", error);
    },
    async brand() {
      const { data, error } = await (await supabase()).from("studio_brands").select("data").eq("user_id", user).maybeSingle();
      if (error) return failed("open your brand", error);
      return data?.data as Brand | undefined;
    },
    async saveBrand(brand) {
      const { error } = await (await supabase()).from("studio_brands").upsert({ user_id: user, data: brand, updated_at: now() });
      if (error) failed("save your brand", error);
    },
    async blob(id) {
      const near = await cache.blob(id).catch(() => undefined);
      if (near) return near;
      const { data, error } = await (await files()).download(path(id));
      if (error || !data) return undefined;
      cache.saveBlob(id, data).catch(() => {});
      return data;
    },
    async saveBlob(id, blob) {
      const { error } = await (await files()).upload(path(id), blob, { contentType: blob.type });
      if (error) failed("upload that file", error);
      cache.saveBlob(id, blob).catch(() => {});
    },
    async oldBlobs() {
      const yesterday = Date.now() - 86_400_000;
      const old: string[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await (await files()).list(user, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
        if (error) return failed("check your files", error);
        old.push(...data.filter((f) => f.created_at && Date.parse(f.created_at) < yesterday).map((f) => f.name));
        if (data.length < 1000) return old;
      }
    },
    async deleteBlobs(ids) {
      for (let i = 0; i < ids.length; i += 100) await (await files()).remove(ids.slice(i, i + 100).map(path));
      await cache.deleteBlobs(ids);
    },
  };
}

let place: Place = local;
export function openAccount(user: string | null) {
  place = user ? account(user) : local;
}
export const forgetCache = () => cache.clear();

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const keepsWork = () => place.keeps();
export const listItems = () => place.items();
export const saveItem = (item: Item) => place.saveItem(item);
export const deleteItem = (id: string) => place.deleteItem(id);
export const getBrand = () => place.brand();
export const saveBrand = (brand: Brand) => place.saveBrand(brand);
export const getBlob = (id: string) => place.blob(id);
export async function saveBlob(blob: Blob) {
  const id = newId();
  await place.saveBlob(id, blob);
  return id;
}

const filesOf = (items: Item[], brand: Brand | undefined) =>
  new Set([brand?.logo, ...(brand?.photos ?? []), ...items.flatMap((i) => [i.doc.media?.blob, i.doc.media?.poster, i.doc.logo, i.ask?.photo])].filter((b): b is string => !!b));

// Removes files that no ad and no brand uses any more. Runs when the studio opens, so undo after delete still works.
export async function tidy(items: Item[], brand: Brand | undefined) {
  const used = filesOf(items, brand);
  const spare = (await place.oldBlobs()).filter((id) => !used.has(id));
  if (spare.length) await place.deleteBlobs(spare);
}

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
