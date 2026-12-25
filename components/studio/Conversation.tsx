"use client";

import { useEffect, useRef, useState } from "react";
import { sizes, type Size } from "@/lib/studio/doc";
import { spoken } from "@/lib/studio/story";
import { viewLabels } from "@/lib/studio/ugc";
import { Storyboard } from "./Storyboard";
import { Mark } from "../Chrome";
import { BlobImg } from "./BrandPage";
import { blank, usePhotos } from "./Create";
import { useStudio } from "./Studio";
import { concepts } from "@/lib/studio/api";
import { exportVideo, shrink } from "@/lib/studio/media";
import { direction, estimate, type Project } from "@/lib/studio/project";
import { goals, langs, type Pack } from "@/lib/studio/recipes";
import { newId, saveBlob, type Item } from "@/lib/studio/store";

async function projects(project?: Project) {
  const res = await fetch(
    "/api/studio/projects",
    project
      ? { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(project) }
      : { cache: "no-store" },
  );
  if (!res.ok) throw Error("Couldn’t sync projects. Check your connection and try again.");
  return project ? [] : ((await res.json()) as Project[]);
}
const reason = (e: unknown) => (e instanceof Error ? e.message : "Please try again.");
const credits = (n: number) => (n >= 100000 ? "Unlimited" : String(Math.max(0, n)));
const cost = (n: number) => n + " clip credit" + (n === 1 ? "" : "s");

function FinishedAd({ item }: { item: Item }) {
  const [url, ready] = useState("");
  const [extension, format] = useState("");
  const [status, message] = useState("Preparing the ad…");
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const [size, resize] = useState<Size>("9:16");
  const [captions, caption] = useState(true);
  const [original, useOriginal] = useState(false);
  const doc = JSON.stringify({ ...item.doc, shots: item.doc.shots?.map(s => ({
    ...s, ...(original && s.view === "in-hand" && { originalFallback: true }),
    ...(!captions && { words: "", cues: [] }),
  })) });
  useEffect(() => {
    ready("");
    fail("");
    message("Preparing the ad…");
    let stopped = false;
    let file = "";
    const timer = setTimeout(() => {
      exportVideo(JSON.parse(doc), size, progress => {
        if (stopped) throw Error("Preview closed");
        message("Assembling ad · " + Math.round(progress * 100) + "%");
      }).then(blob => {
        if (stopped) return;
        format(blob.type.includes("webm") ? "webm" : "mp4");
        file = URL.createObjectURL(blob);
        ready(file);
      }).catch(e => { if (!stopped) fail(reason(e)); });
    }, 100);
    return () => { stopped = true; clearTimeout(timer); if (file) URL.revokeObjectURL(file); };
  }, [doc, attempt, size]);
  return <section style={{ display: "grid", justifyItems: "center", gap: 10 }}>
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
      <select aria-label="Download size" value={size} onChange={e => resize(e.target.value as Size)}>
        {sizes.map(s => <option key={s.id} value={s.id}>{s.label} · {s.id}</option>)}
      </select>
      <label><input type="checkbox" checked={captions} onChange={e => caption(e.target.checked)} /> Captions</label>
      {item.doc.shots?.some(s => s.view === "in-hand" && !s.originalFallback) &&
        <label><input type="checkbox" checked={original} onChange={e => useOriginal(e.target.checked)} /> Replace in-hand shot with original photo</label>}
    </div>
    {error ? <><p role="alert">{error}</p><button onClick={() => { fail(""); retry(n => n + 1); }}>Retry assembly · 0 credits</button></>
      : url ? <><video ref={player} controls playsInline src={url} style={{ maxHeight: "48vh", maxWidth: "100%", borderRadius: 12 }} />
        <div aria-label="Review shots" role="group" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {item.doc.shots?.map((s, i) => <button key={i} type="button" className="link" onClick={() => {
            if (!player.current) return;
            player.current.currentTime = item.doc.shots!.slice(0, i).reduce((sum, part) => sum + part.seconds, 0);
            void player.current.play().catch(() => {});
          }}>{i + 1} · {s.originalFallback || (original && s.view === "in-hand") ? "Original photo" : s.view ? viewLabels[s.view] : "Shot"}</button>)}
        </div>
        <a className="chatAction" href={url} download={item.name + "-" + size.replace(":", "x") + (captions ? "-captioned" : "-clean") + "." + extension}>Download {extension.toUpperCase()}</a></>
      : <p role="status">{status} · Keep this tab open</p>}
    <small>AI presenter · Review the product and publishing disclosures.</small>
  </section>;
}

export function Conversation({ account, manual }: { account: boolean; manual: () => void }) {
  const { left, brand, items, setBrand, draft, addPack, retry, replaceShot } = useStudio();
  const photos = usePhotos();
  const [history, list] = useState<Project[]>([]);
  const [current, show] = useState<Project>();
  const [text, type] = useState("");
  const [work, busy] = useState("");
  const [error, report] = useState("");
  const [open, expand] = useState(false);
  const [picker, pick] = useState(false);
  const [url, link] = useState("");
  const [source, sourceText] = useState("");
  const [filter, search] = useState("");
  const [menu, toggle] = useState(false);
  const [pending, unsaved] = useState(false);
  const [pack, set] = useState<Pack>(() => ({
    subject: draft.current?.subject ?? "",
    detail: draft.current?.detail ?? "",
    photo: draft.current?.photo ?? "",
    goal: draft.current?.goal ?? "intro",
    lang: draft.current?.lang ?? "en",
    clip: false,
    adType: "ugc",
  }));

  const top = useRef<HTMLDivElement>(null);
  const products = brand.entries?.filter((e) => e.kind === "Products") ?? [];
  useEffect(() => {
    let gone = false;
    if (account)
      projects()
        .then((rows) => {
          if (!gone) list((prev) => [...prev, ...rows.filter((r) => !prev.some((p) => p.id === r.id))]);
        })
        .catch((e) => {
          if (!gone) report(reason(e));
        });
    return () => {
      gone = true;
    };
  }, [account]);
  function update(change: Partial<Pack>) {
    set((old) => ({ ...old, ...change }));
    report("");
  }
  function start(p?: Project) {
    if (work) return;
    show(p);
    set(p?.pack ?? { subject: "", detail: "", photo: "", goal: "intro", lang: "en", clip: false, adType: "ugc" });
    type("");
    report("");
    pick(false);
    toggle(false);
    expand(false);
    unsaved(false);
    sourceText("");
    link("");
    if (!p) draft.current = null;
    top.current?.scrollTo(0, 0);
  }
  function remember(p: Project) {
    show(p);
    list((rows) => [p, ...rows.filter((x) => x.id !== p.id)]);
  }
  async function sync(p: Project) {
    remember(p);
    unsaved(true);
    await projects(p);
    unsaved(false);
  }
  function result(p: Project) {
    return items.find((i) => i.id === p.item || i.project === p.id);
  }
  const item = current && result(current);
  const selected = current?.concepts[current.selected];
  const balance = left?.clip ?? 0;
  const quote = selected && estimate(selected, balance);
  const rendered = !!(item || current?.item);
  const changed =
    current &&
    (pack.adType !== current.pack.adType ||
      pack.photo !== current.pack.photo ||
      pack.goal !== current.pack.goal ||
      pack.lang !== current.pack.lang ||
      pack.subject !== current.pack.subject ||
      pack.detail !== current.pack.detail);
  const failed = item?.failedShots ?? [];
  const done = item?.doc.shots?.filter((s) => s.blob).length ?? 0;
  const disabled = !!work;
  async function upload(file?: File) {
    if (!file) return;
    busy("Saving photo");
    report("");
    try {
      const photo = await saveBlob(await shrink(file));
      setBrand({ ...brand, photos: [photo, ...brand.photos] });
      update({ photo });
      pick(false);
    } catch (e) {
      report(reason(e));
    } finally {
      busy("");
    }
  }
  async function read(url: string, brief?: string) {
    update({ photo: "", subject: "", detail: "" });
    sourceText("");
    busy("Reading product page");
    report("");
    try {
      const r = await fetch("/api/studio/brand/website", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, product: true }),
      });
      if (!r.ok) throw Error("Couldn’t read the product page. Enter the details and upload a photo.");
      const data = await r.json();
      const photo = typeof data.photoData === "string" && data.photoData.startsWith("data:image/jpeg;base64,")
        ? await saveBlob(await (await fetch(data.photoData)).blob()) : "";
      const listing = { ...pack, photo, subject: data.name, detail: "" };
      set(listing);
      if (photo) setBrand({ ...brand, photos: [photo, ...brand.photos] });
      sourceText(data.description);
      expand(true);
      pick(false);
      type((t) => t.replace(url, "").trim());
      if (!photo) {
        pick(true);
        return report("No usable listing image. Upload a clear, front-facing photo with a readable label.");
      }
      if (brief !== undefined && listing.adType === "ugc") await plan(listing, brief);
    } catch (e) {
      report(reason(e));
      expand(true);
    } finally {
      busy("");
    }
  }
  async function plan(listing?: Pack, brief?: string) {
    if (disabled) return;
    const active = listing ?? pack;
    const message = brief ?? text.trim();
    const address = message.match(/https?:\/\/[^\s]+/i)?.[0];
    if (address && !listing) {
      link(address);
      return read(address, message.replace(address, "").trim());
    }
    if (!active.photo) {
      pick(true);
      return report("Choose a product or add its photo first.");
    }
    if (!active.subject.trim()) {
      expand(true);
      return report("Give the product a name so the captions use the right words.");
    }
    if (!account || !left?.on)
      return report("AI planning needs a connected Studio account. You can still use the design editor.");
    if (left.confirm) return report("Confirm your email to start planning.");
    const messages = [
      ...(listing ? [] : current?.messages ?? []),
      message || "Show three different advertising concepts for " + active.subject + ".",
    ];
    if (messages.length > 12) return report("Start a new chat to explore more ideas.");
    report("");
    busy("Planning three storyboards");
    expand(false);
    pick(false);
    try {
      const ideas = await concepts(active, direction(messages, listing ? undefined : selected));
      if (ideas.length !== 3) throw Error("Please try a different brief.");
      const next = { id: newId(), pack: active, messages, concepts: ideas, selected: 0, updated: Date.now() };
      type("");
      sourceText("");
      link("");
      top.current?.scrollTo(0, 0);
      await sync(next);
    } catch (e) {
      report(reason(e));
    } finally {
      busy("");
    }
  }
  async function save(p: Project) {
    if (disabled) return;
    busy("Saving storyboard");
    report("");
    try {
      await sync(p);
    } catch (e) {
      report(reason(e));
    } finally {
      busy("");
    }
  }
  async function replace(index: number) {
    if (!item || disabled || balance < 1 || !window.confirm("Replace shot " + (index + 1) + " for 1 clip credit? The current visual will be replaced. Voice and other shots stay the same.")) return;
    busy("Replacing shot " + (index + 1));
    report("");
    try { await replaceShot(item, index); }
    catch (error) { report(reason(error)); }
    finally { busy(""); }
  }
  async function render() {
    if (!current || !selected || !quote || quote.missing || disabled || rendered || changed || pending || !left?.on)
      return;
    report("");
    busy("Submitting the selected storyboard");
    try {
      const [made] = await addPack({ ...current.pack, story: selected }, current.id);
      if (!made) throw Error("This render was removed. Start a new project.");
      await sync({ ...current, item: made.id, updated: Date.now() });
    } catch (e) {
      report(reason(e));
    } finally {
      busy("");
    }
  }
  function editor() {
    draft.current = { ...blank, ...pack, photo: pack.photo || undefined, format: "image" };
    manual();
  }
  const recent = history.filter((p) =>
    (p.pack.subject + " " + p.messages.join(" ")).toLowerCase().includes(filter.toLowerCase()),
  );
  return (
    <div className="chatShell">
      <aside className="chatSide" data-visible={menu}>
        <header>
          <h1>Studio</h1>
          <button onClick={() => toggle(false)} aria-label="Close projects">
            ×
          </button>
        </header>
        <button className="newChat" disabled={disabled} onClick={() => start()}>
          ＋ New chat
        </button>
        <button disabled={disabled} onClick={editor}>
          Static & video ad editor
        </button>
        <h2>Recent projects</h2>
        {history.length > 3 && (
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        )}
        {!recent.length && <small>{filter ? "No matches" : "Your storyboards will appear here."}</small>}
        {recent.map((p) => (
          <button
            key={p.id}
            className="chatRecent"
            disabled={disabled}
            aria-current={p.id === current?.id ? "true" : undefined}
            onClick={() => start(p)}
          >
            <BlobImg id={p.pack.photo} alt="" />
            <span>
              <b>{p.pack.subject}</b>
              <small>
                {result(p)?.status ?? (p.item ? "Removed" : "Draft")} · {p.concepts[p.selected].title}
              </small>
            </span>
          </button>
        ))}
      </aside>
      <div className="chatMain">
        <header className="chatTop">
          <button onClick={() => toggle(true)}>☰ Projects</button>
          <b>{current?.pack.subject ?? "New chat"}</b>
          <a href="#plan">{left?.on ? credits(balance) + " clip credits" : "My plan"}</a>
        </header>
        <div className="chatStream" ref={top}>
          <div className="chatThread" data-empty={!current}>
            {!current && (
              <div className="chatIntro">
                <Mark />
                <h2>What are we advertising?</h2>
                <p>Create a product video or a creator-led UGC ad. Choose from three ad concepts before spending clip credits.</p>
              </div>
            )}
            {current && selected && quote && (
              <>
                {current.messages.length > 1 && (
                  <details>
                    <summary>Earlier brief · {current.messages.length - 1}</summary>
                    {current.messages.slice(0, -1).map((m, i) => (
                      <p key={i}>{m}</p>
                    ))}
                  </details>
                )}
                <div className="chatBubble">
                  <BlobImg id={current.pack.photo} alt="" />
                  <span>{current.messages.at(-1)}</span>
                </div>
                <div className="chatReply">
                  <Mark />
                  <div>
                    <strong>{current.pack.subject}</strong>
                    {current.pack.detail && " · " + current.pack.detail}
                    <p>
                      {rendered ? "Selected storyboard" : "Choose a direction or ask for changes."} Vertical video ·
                      9:16 · {langs.find((l) => l.id === current.pack.lang)?.label}
                    </p>
                  </div>
                </div>
                <div className="chatBoards" role="group" aria-label="Storyboards">
                  {current.concepts.map((c, i) => {
                    const q = estimate(c, balance);
                    return (
                      <button
                        key={i}
                        aria-pressed={current.selected === i}
                        disabled={disabled || rendered}
                        onClick={() => save({ ...current, selected: i, updated: Date.now() })}
                      >
                        <div className="chatFrame">
                          <Storyboard concept={c} />
                          <span>{current.selected === i ? "✓" : "0" + (i + 1)}</span>
                        </div>
                        <div className="chatCopy">
                          <b>{c.title}</b>
                          <small>
                            ~{q.seconds}s · {cost(q.credits)}
                          </small>
                          <strong>“{c.hook}”</strong>
                          <p>{c.plot}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <details className="chatShots" key={current.id + current.selected} open={!!item}>
                  <summary>
                    {item
                      ? done + " of " + selected.shots.length + " shots ready"
                      : selected.title + " · View " + selected.shots.length + " shots"}
                  </summary>
                  {selected.shots.map((shot, i) => (
                    <div key={i}>
                      <b>{failed.includes(i) ? "!" : item?.doc.shots?.[i]?.blob ? "✓" : i + 1}</b>
                      <span>
                        {shot.view ? viewLabels[shot.view] : shot.action}
                        <small>{shot.line || shot.words}</small>
                        {item?.doc.shots?.[i]?.originalFallback &&
                          <small>Label or grip unverified. Original photo used.</small>}
                        {!rendered && shot.view && <button className="link" disabled={disabled} onClick={() => {
                          const value = window.prompt("Edit narration for shot " + (i + 1), shot.line);
                          if (value === null) return;
                          const line = spoken(value, current.pack);
                          if (!line) return report("Use up to 24 words and verified product facts. Avoid testimonials.");
                          const shots = selected.shots.map((s, n) => n === i ? { ...s, line } : s);
                          void save({ ...current, concepts: current.concepts.map((c, j) => j === current.selected ? { ...c, shots } : c) });
                        }}>Edit narration</button>}
                        {item?.status === "ready" && item.doc.productOverlay && shot.view !== "product" &&
                          <button className="link" disabled={disabled || balance < 1} onClick={() => replace(i)}>Replace visual · 1 credit</button>}
                      </span>
                      <small>{Number((item?.doc.shots?.[i]?.seconds ?? shot.seconds).toFixed(1))}s</small>
                    </div>
                  ))}
                </details>
                {!rendered ? (
                  <div className="chatQuote">
                    <div>
                      <b>Estimated cost · {cost(quote.credits)}</b>
                      <small>
                        {text.trim()
                          ? "Send your revision or clear it to generate."
                          : quote.missing
                            ? "You need " + cost(quote.missing) + " more. Your storyboard can wait."
                            : changed
                              ? "Send your changes to update the storyboard."
                              : current.pack.adType === "ugc" ? "30 seconds · Check the label. Unverified in-hand photos revert to the original." : "One credit per shot. Voice timing can change the length."}
                      </small>
                    </div>
                    <button
                      className="chatAction"
                      disabled={!!(disabled || pending || changed || quote.missing || !left?.on || text.trim())}
                      onClick={render}
                    >
                      Generate video
                    </button>
                  </div>
                ) : (
                  <div className="chatQuote">
                    <div role="status">
                      <b>
                        {!item
                          ? "Ad removed"
                          : item.status === "ready"
                            ? item.doc.productOverlay ? "All four shots ready" : "Your video is ready"
                            : item.status === "working"
                              ? "Making your video"
                              : "Render interrupted"}
                      </b>
                      <small>
                        {item?.status === "failed"
                          ? item.error
                          : item?.status === "working"
                            ? "You can leave Studio. Completed shots are saved."
                            : ""}
                      </small>
                    </div>
                    {item?.status === "ready" && (
                      <a className="chatAction" href={"#edit-" + item.id}>
                        Edit & export
                      </a>
                    )}
                    {item?.status === "failed" && balance < failed.length && (
                      <small>You need {cost(failed.length - balance)} more to resume.</small>
                    )}
                    {item?.status === "failed" && (
                      <button
                        className="chatAction"
                        disabled={disabled || balance < failed.length}
                        onClick={() => retry(item)}
                      >
                        Resume · {cost(failed.length)}
                      </button>
                    )}
                  </div>
                )}
                {item?.status === "ready" && item.doc.productOverlay && <FinishedAd key={item.id} item={item} />}
                {pending && !disabled && <button onClick={() => save(current)}>Retry saving project</button>}
              </>
            )}
          </div>
          <div className="chatDock">
            {work && (
              <p className="chatWait" role="status">
                {work}…
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void plan();
              }}
            >
              {picker && (
                <div className="chatPicker">
                  <label>
                    ＋ Upload photo
                    <input
                      type="file"
                      accept="image/*"
                      disabled={disabled}
                      onChange={(e) => upload(e.target.files?.[0])}
                    />
                  </label>
                  {products.map((e) => (
                    <button
                      type="button"
                      disabled={disabled}
                      key={e.id}
                      onClick={() => {
                        update({ subject: e.name, detail: e.detail, photo: e.photo ?? "" });
                        pick(false);
                      }}
                    >
                      {e.photo && <BlobImg id={e.photo} alt="" />}
                      {e.name}
                    </button>
                  ))}
                  {photos
                    .filter((id) => !products.some((e) => e.photo === id))
                    .map((photo, i) => (
                      <button
                        type="button"
                        disabled={disabled}
                        key={photo}
                        onClick={() => {
                          update({ photo });
                          pick(false);
                        }}
                      >
                        <BlobImg id={photo} alt={"Photo " + (i + 1)} />
                      </button>
                    ))}
                </div>
              )}
              {(open || !current) && (
                <div className="chatFields">
                  <input
                    maxLength={60}
                    aria-label="Product name"
                    disabled={disabled}
                    placeholder="Product name"
                    value={pack.subject}
                    onChange={(e) => update({ subject: e.target.value })}
                  />
                  <input
                    maxLength={40}
                    aria-label="Verified detail"
                    disabled={disabled}
                    placeholder="Offer or verified detail (optional)"
                    value={pack.detail}
                    onChange={(e) => update({ detail: e.target.value })}
                  />
                </div>
              )}
              {open && (
                <div className="chatFields">
                  <input
                    type="url"
                    aria-label="Product URL"
                    placeholder="https://…"
                    value={url}
                    onChange={(e) => link(e.target.value)}
                  />
                  <button type="button" disabled={!url || disabled} onClick={() => read(url)}>
                    Read page
                  </button>
                </div>
              )}
              {source && (
                <details>
                  <summary>Review listing details</summary>
                  {source}
                </details>
              )}
              <textarea
                aria-label="Creative brief"
                placeholder={
                  current
                    ? "Ask for a different hook, setting or camera move…"
                    : "Describe your ad or paste a product link…"
                }
                value={text}
                maxLength={800}
                disabled={disabled}
                rows={current ? 2 : 3}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void plan();
                  }
                }}
                onChange={(e) => type(e.target.value)}
              />
              <div className="chatTools">
                <button
                  type="button"
                  disabled={disabled}
                  aria-label="Add product photo"
                  aria-expanded={picker}
                  title="Upload or choose a product"
                  onClick={() => pick(!picker)}
                >
                  {pack.photo ? <BlobImg id={pack.photo} alt="" /> : "＋"}
                </button>
                <button
                  type="button"
                  title="Review product or import a URL"
                  aria-expanded={open}
                  onClick={() => expand(!open)}
                >
                  {open ? "Close" : "Product"}
                </button>
                <select disabled={disabled} aria-label="Ad type" value={pack.adType ?? ""} onChange={e => update({ adType: e.target.value === "ugc" ? "ugc" : e.target.value === "video" ? "video" : undefined })}>
                  <option value="">Auto</option><option value="ugc">UGC ad</option><option value="video">Product video</option>
                </select>
                <select
                  disabled={disabled}
                  aria-label="Goal"
                  value={pack.goal}
                  onChange={(e) => update({ goal: e.target.value as Pack["goal"] })}
                >
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
                <select
                  disabled={disabled}
                  aria-label="Language"
                  value={pack.lang}
                  onChange={(e) => update({ lang: e.target.value as Pack["lang"] })}
                >
                  {langs.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <button
                  className="chatAction"
                  title="Plan three storyboards"
                  aria-label="Plan three storyboards"
                  disabled={disabled || !!(current && !text.trim() && !changed)}
                >
                  ↑
                </button>
              </div>
            </form>
            <footer>
              <span>Send to plan · 0 clip credits · Uses paid AI API</span>
              <span>9:16 · {pack.adType === "ugc" ? "30s UGC ad" : "Video ad"}</span>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}

