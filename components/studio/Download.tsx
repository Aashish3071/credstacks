"use client";
import { PlacementSheet } from "./PlacementSheet";

import { useEffect, useRef, useState } from "react";
import { sizes, type Size } from "@/lib/studio/doc";
import { exportImage, exportVideo } from "@/lib/studio/media";
import { saveFile } from "@/lib/studio/save";
import type { Item } from "@/lib/studio/store";

type State = { at: number } | { blob: Blob } | { error: string } | undefined;

// Making a file and saving it are two taps, because phones only open the share sheet straight after a tap.
export function Download(props:{item:Item;onClose:()=>void}) {
  return props.item.kind==="image" ? <PlacementSheet {...props}/> : <VideoDownload {...props}/>;
}

function VideoDownload({ item, onClose }: { item: Item; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState<Partial<Record<Size, State>>>({});
  const busy = Object.values(files).some((f) => f && "at" in f);

  useEffect(() => dialog.current?.showModal(), []);

  async function make(size: Size) {
    const set = (s: State) => setFiles((f) => ({ ...f, [size]: s }));
    set({ at: 0 });
    try {
      set({ blob: item.kind === "video" ? await exportVideo(item.doc, size, (at) => set({ at })) : await exportImage(item.doc, size) });
    } catch (err) {
      console.error(err);
      set({ error: err instanceof Error ? err.message : "That didn't work. Please try again." });
    }
  }
  const name = (size: Size, blob: Blob) => `${item.name.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "ad"}-${size.replace(":", "x")}.${item.kind === "video" ? (blob.type.includes("webm") ? "webm" : "mp4") : "png"}`;

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="dl" onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div>
        <h2 id="dl">Download</h2>
        {item.doc.ai && <p>This ad uses an AI presenter. Review platform disclosure settings before posting.</p>}
        <ul>
          {sizes.map((s) => {
            const f = files[s.id];
            return (
              <li key={s.id}>
                <i style={{ aspectRatio: `100 / ${s.h}` }} />
                <div>
                  <b>{s.label}</b>
                  <span role={f && "error" in f ? "alert" : undefined}>{f && "error" in f ? f.error : s.use}</span>
                </div>
                {f && "blob" in f ? (
                  <button type="button" className="btn main" onClick={() => saveFile(f.blob, name(s.id, f.blob))}>Save</button>
                ) : f && "at" in f ? (
                  <span className="pct" role="status">{item.kind === "video" ? `${Math.round(f.at * 100)}%` : "Making…"}</span>
                ) : (
                  <button type="button" className="btn" disabled={busy} onClick={() => make(s.id)}>{f ? "Try again" : "Get file"}</button>
                )}
              </li>
            );
          })}
        </ul>
        {item.kind === "video" && <p>Keep this page open while a video is being made.</p>}
        <button type="button" className="btn" onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  );
}
