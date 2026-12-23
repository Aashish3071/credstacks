// Where the studio keeps its work. For now that is this browser (IndexedDB). When accounts are connected,
// only this file has to change: every screen goes through these few functions.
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

const NAMES = ["items", "blobs", "kv"] as const;
type Shelf = (typeof NAMES)[number];

let open: Promise<IDBDatabase | null> | null = null;
const memory: Record<Shelf, Map<string, unknown>> = { items: new Map(), blobs: new Map(), kv: new Map() };

const db = () =>
  (open ??= new Promise((done) => {
    try {
      const req = indexedDB.open("credstacks-studio", 1);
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
const get = async <T>(s: Shelf, key: string) =>
  ((await db()) ? await run(s, "readonly", (o) => o.get(key)) : memory[s].get(key)) as T | undefined;
const drop = async (s: Shelf, key: string) => {
  if (await db()) await run(s, "readwrite", (o) => o.delete(key));
  else memory[s].delete(key);
};

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const keepsWork = async () => !!(await db());

export const listItems = async () => ((await db()) ? await run("items", "readonly", (o) => o.getAll()) : [...memory.items.values()]) as Item[];
export const saveItem = (item: Item) => put("items", item.id, item);
export const deleteItem = (id: string) => drop("items", id);
export const getBrand = () => get<Brand>("kv", "brand");
export const saveBrand = (brand: Brand) => put("kv", "brand", brand);
export const getBlob = (id: string) => get<Blob>("blobs", id);
export async function saveBlob(blob: Blob) {
  const id = newId();
  await put("blobs", id, blob);
  return id;
}

// Removes files that no ad and no brand uses any more. Runs when the studio opens, so undo after delete still works.
export async function tidy(items: Item[], brand: Brand | undefined) {
  if (!(await db())) return;
  const used = new Set<string | null | undefined>([brand?.logo, ...(brand?.photos ?? [])]);
  for (const i of items) [i.doc.media?.blob, i.doc.media?.poster, i.doc.logo, i.ask?.photo].forEach((b) => used.add(b));
  const all = (await run("blobs", "readonly", (o) => o.getAllKeys())) as string[];
  await Promise.all(all.filter((k) => !used.has(k)).map((k) => drop("blobs", k)));
}
