"use client";

import { useEffect, useRef, useState } from "react";
import { sizes, type Size } from "@/lib/studio/doc";
import { spoken } from "@/lib/studio/story";
import { CREDIT_MEANING, shotCredits } from "@/lib/studio/credits";
import { UgcDirector } from "./UgcDirector";
import { viewLabels } from "@/lib/studio/ugc";
import { Storyboard } from "./Storyboard";
import { Mark } from "../Chrome";
import { BlobImg } from "./BrandPage";
import { usePhotos } from "./Create";
import { go, useStudio } from "./Studio";
import { concepts } from "@/lib/studio/api";
import { exportHyperframes } from "@/lib/studio/hyperframes-export";
import { exportVideo, shrink } from "@/lib/studio/media";
import { direction, estimate, type Project } from "@/lib/studio/project";
import { goals, langs, type Pack } from "@/lib/studio/recipes";
import { newId, saveBlob, type Item } from "@/lib/studio/store";

export async function projects(project?: Project) {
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
const cost = (n: number) => n + " credit" + (n === 1 ? "" : "s");

function FinishedAd({ item }: { item: Item }) {
  const [url, ready] = useState("");
  const [extension, format] = useState("");
  const [status, message] = useState("Preparing the ad…");
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const [projectExport, setProjectExport] = useState("");
  const player = useRef<HTMLVideoElement>(null);
  const [size, resize] = useState<Size>("9:16");
  const [captions, caption] = useState(item.doc.shots?.some(s=>s.words) ?? true);
  const [cta, setCta] = useState("");
  const [headline, setHeadline] = useState("");
  const [original, useOriginal] = useState(false);
  const doc = JSON.stringify({ ...item.doc,
    texts: item.doc.texts.map(t => t.role === "cta" && cta ? { ...t, text: cta } :
      t.role === "headline" && headline ? { ...t, text: headline } : t),
    shots: item.doc.shots?.map(s => ({
    ...s, ...(original && s.view === "in-hand" && { originalFallback: true }),
    ...(captions ? {words:s.words || s.line || ""} : { words: "", cues: [] }),
  })) });
  async function handoff(){
    if(projectExport==="Preparing project…")return;
    setProjectExport("Preparing project…");
    try{const zip=await exportHyperframes(JSON.parse(doc),size);const href=URL.createObjectURL(zip);const a=document.createElement("a");a.href=href;a.download="credstacks-hyperframes.zip";a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);setProjectExport("Project downloaded.");}catch(e){setProjectExport(reason(e));}
  }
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
      {!item.doc.handsOn && item.doc.shots?.some(s => s.view === "in-hand" && !s.originalFallback) &&
        <label><input type="checkbox" checked={original} onChange={e => useOriginal(e.target.checked)} /> Replace in-hand shot with original photo</label>}
    </div>
    <details className="endVariants">
      <summary>End card variations · 0 credits</summary>
      <label>Headline<select value={headline} onChange={e => setHeadline(e.target.value)}>
        <option value="">Original headline</option>
        {item.doc.shots?.map((s, i) => s.line && s.line.length <= 70 && <option key={i} value={s.line}>{s.line}</option>)}
      </select></label>
      <label>Call to action<select value={cta} onChange={e => setCta(e.target.value)}>
        <option value="">Original button</option>
        {["Learn more", "Shop now", "View product", "अभी देखें", "Abhi dekhein"].map(t => <option key={t}>{t}</option>)}
      </select></label>
    </details>
    {error ? <><p role="alert">{error}</p><button onClick={() => { fail(""); retry(n => n + 1); }}>Retry assembly · 0 credits</button></>
      : url ? <><video ref={player} controls playsInline onError={()=>fail("This browser could not play the assembled video. Retry assembly or open this project on another device.")} src={url} style={{ maxHeight: "48vh", maxWidth: "100%", borderRadius: 12 }} />
        <div aria-label="Review shots" role="group" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {item.doc.shots?.map((s, i) => <button key={i} type="button" className="link" onClick={() => {
            if (!player.current) return;
            player.current.currentTime = item.doc.shots!.slice(0, i).reduce((sum, part) => sum + part.seconds, 0);
            void player.current.play().catch(() => {});
          }}>{i + 1} · {item.doc.handsOn && s.view ? viewLabels[s.view] : s.originalFallback || (original && s.view === "in-hand") ? "Original photo" : s.moving ? "Product demo" : s.view ? viewLabels[s.view] : "Shot"}</button>)}
        </div>
        <a className="chatAction" href={url} download={item.name + "-" + size.replace(":", "x") + (captions ? "-captioned" : "-clean") + "." + extension}>Download {extension.toUpperCase()}</a></>
      : <p role="status">{status} · Keep this tab open</p>}
    <button type="button" disabled={projectExport==="Preparing project…"} onClick={handoff}>Export editable HyperFrames project · 0 credits</button>
    {projectExport && <small role="status">{projectExport}</small>}
    <small>{item.doc.ai?"AI presenter · ":""}Review the product and publishing disclosures.</small>
  </section>;
}

export function Conversation({ account, route }: { account: boolean; route: string }) {
  const { left, brand, items, setBrand, draft, addPack, retry, replaceShot } = useStudio();
  const photos = usePhotos();
  const [history, list] = useState<Project[]>([]);
  const [current, show] = useState<Project>();
  const [audience, target] = useState("");
  const [text, type] = useState("");
  const [work, busy] = useState("");
  const [error, report] = useState("");
  const [open, expand] = useState(false);
  const [picker, pick] = useState(false);
  const [url, link] = useState("");
  const [source, sourceText] = useState("");
  const [filter, search] = useState("");
  const [reuse, setReuse] = useState("");
  const creators = items.filter(i => i.status === "ready" && i.doc.presenterPhoto);
  const [menu, toggle] = useState(route === "boards");
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const panel = drawer.current;
    if (!panel) return;
    if (!menu) { panel.close(); return; }
    panel.showModal();
    const desktop = matchMedia("(min-width:861px)");
    const close = () => toggle(false);
    desktop.addEventListener("change", close);
    return () => { desktop.removeEventListener("change", close); };
  }, [menu]);
  const [pending, unsaved] = useState(false);
  const [pack, set] = useState<Pack>(() => ({
    subject: draft.current?.subject ?? "",
    detail: draft.current?.detail ?? "",
    photo: draft.current?.photo ?? "",
    goal: draft.current?.goal ?? "intro",
    lang: draft.current?.lang ?? "en",
    clip: false,
    adType: route === "video" ? "video" : "ugc",
  }));

  const top = useRef<HTMLDivElement>(null);
  const products = brand.entries?.filter((e) => e.kind === "Products") ?? [];
  useEffect(() => {
    let gone = false;
    if (account)
      projects()
        .then((rows) => {
          if (!gone && route.startsWith("board-")) {
            const saved = rows.find(p => p.id === route.slice(6));
            if (saved) start(saved);
            else report("Storyboard unavailable. Open Projects to choose another.");
          }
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
    target("");
    setReuse("");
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
  const balance = left?.credit ?? 0;
  const demo = item ? !!item.doc.handsOn : current?.pack.adType === "ugc";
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
  const priceOf = (i: number) => item?.costs?.[i] ?? shotCredits(selected?.shots ?? [], i, !!selected?.presenter);
  const resume = failed.reduce((sum, i) => sum + priceOf(i), 0);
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
      if (brief !== undefined) type(brief);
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
      return report("AI planning needs a connected Studio account.");
    if (left.confirm) return report("Confirm your email to start planning.");
    const messages = [
      ...(listing ? [] : current?.messages ?? []),
      [message || "Show three different advertising concepts for " + active.subject + ".", audience.trim() && "Intended audience — " + audience.trim()].filter(Boolean).join("\n"),
    ];
    if (messages.length > 12) return report("Start a new brief to explore more ideas.");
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
    if (!item || disabled || balance < priceOf(index) || !window.confirm("Film shot " + (index + 1) + " again for " + cost(priceOf(index)) + "? The current visual will be replaced. The script and the other shots stay the same.")) return;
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
      const story = { ...selected, reuse: demo && reuse ? reuse : undefined };
      const [made] = await addPack({ ...current.pack, story }, current.id);
      if (!made) throw Error("This render was removed. Start a new project.");
      await sync({ ...current, item: made.id, updated: Date.now() });
    } catch (e) {
      report(reason(e));
    } finally {
      busy("");
    }
  }
  useEffect(() => {
    if (current && matchMedia("(max-width:860px)").matches)
      top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [current?.id]);
  const recent = history.filter((p) =>
    (p.pack.subject + " " + p.messages.join(" ")).toLowerCase().includes(filter.toLowerCase()),
  );
  const projectList = (
    <>
        <header>
          <h1>Studio</h1>
          <button onClick={() => toggle(false)} aria-label="Close projects">
            ×
          </button>
        </header>
        <button className="newChat" disabled={disabled} onClick={() => { draft.current = null; go(pack.adType === "ugc" ? "ugc" : "video"); }}>
          ＋ New video brief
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
    </>
  );
  if(current?.pack.adType==="ugc" && selected && !rendered) return <UgcDirector key={current.id} initial={current}
    balance={balance} enabled={!!left?.on} saved={creators}
    editBrief={p=>{
      draft.current={...p.pack,format:"ugc",prompt:p.prompt ?? p.messages.at(-1),detail:p.facts ?? p.pack.detail,mode:p.mode,reuseStyle:p.reuseStyle};
      go("ugc");
    }}
    persist={sync}
    generate={async p=>{
      const [made]=await addPack({...p.pack,story:p.concepts[p.selected]},p.id);
      if(!made) throw Error("This render was removed. Start a new project.");
      try { await sync({...p,item:made.id,updated:Date.now()}); }
      catch { report("Video submitted. Check My ads for progress."); }
    }}/>;
  return (
    <div className="chatShell">

      <dialog ref={drawer} className="chatSide projectsDialog" aria-label="Projects" onClose={() => toggle(false)}
        onClick={e => { if (e.target === e.currentTarget && e.clientX > e.currentTarget.getBoundingClientRect().right) toggle(false); }}>
        {menu && projectList}
      </dialog>
      <div className="chatMain">
        <header className="chatTop">
          <button aria-haspopup="dialog" aria-expanded={menu} onClick={() => toggle(true)}><span aria-hidden="true">☰ </span>Projects</button>
          <b>{current?.pack.subject ?? "Video brief"}</b>

        </header>
        <div className="chatStream" ref={top}>
          <div className="chatThread" data-empty={!current}>
            {!current && (
              <div className="chatIntro">
                <h2>{pack.adType === "ugc" ? "UGC ad" : "Product video"}</h2>
                <p>Add a product, compare three storyboards, then approve the script and clip cost.</p>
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
                      <div className="shotInfo">
                        {demo && shot.view ? viewLabels[shot.view] : item?.doc.shots?.[i]?.moving ? "Product demo" : shot.view ? viewLabels[shot.view] : shot.action}
                        <small>{shot.line || shot.words}</small>
                        {(shot.camera || shot.light) && <small>{[shot.camera && "Camera: " + shot.camera, shot.light && "Light: " + shot.light].filter(Boolean).join(" ")}</small>}
                        {demo && (shot.view ? shot.view === "application" : i === 2) && <small>{shot.action}</small>}
                        {item?.doc.shots?.[i]?.originalFallback &&
                          <small>Label or grip unverified. Original photo used.</small>}
                        {!rendered && shot.view && <details className="editLine">
                          <summary>Edit narration</summary>
                          <form onSubmit={e => {
                            e.preventDefault();
                            const line = spoken(new FormData(e.currentTarget).get("line"), current.pack);
                            const field = e.currentTarget.querySelector("textarea")!;
                            if (!line) {
                              field.setCustomValidity("Use up to 24 words and verified product facts. Avoid testimonials.");
                              field.reportValidity();
                              return;
                            }
                            const shots = selected.shots.map((s, n) => n === i ? { ...s, line } : s);
                            e.currentTarget.closest("details")!.open = false;
                            void save({ ...current, concepts: current.concepts.map((c, j) => j === current.selected ? { ...c, shots } : c) });
                          }}>
                            <textarea aria-label={"Narration for shot " + (i + 1)} name="line" required maxLength={160}
                              rows={4} defaultValue={shot.line} onInput={e => e.currentTarget.setCustomValidity("")} />
                            <button className="link" disabled={disabled}>Save line</button>
                          </form>
                        </details>}
                        {item?.status === "ready" && item.doc.productOverlay && (demo || shot.view !== "product") &&
                          <button className="link" disabled={disabled || balance < priceOf(i)} onClick={() => replace(i)}>Film again · {cost(priceOf(i))}</button>}
                      </div>
                      <small>{Number((item?.doc.shots?.[i]?.seconds ?? shot.seconds).toFixed(1))}s</small>
                    </div>
                  ))}
                </details>
                {!rendered && demo && creators.length > 0 &&
                  <div className="presenterOptions">
                    <label>Presenter and voice
                      <select disabled={disabled} value={reuse} onChange={e => setReuse(e.target.value)}>
                        <option value="">New presenter</option>
                        {creators.map(i => <option key={i.id} value={i.id}>Reuse from {i.name} · {new Date(i.created).toLocaleDateString()}</option>)}
                      </select>
                    </label>
                  </div>}
                {!rendered ? (
                  <div className="chatQuote">
                    <div>
                      <b aria-live="polite">Estimated cost · {cost(quote.credits)}</b>
                      <small>
                        {text.trim()
                          ? "Send your revision or clear it to generate."
                          : quote.missing
                            ? "You need " + cost(quote.missing) + " more. Your storyboard can wait."
                            : changed
                              ? "Send your changes to update the storyboard."
                              : CREDIT_MEANING + " This one is about " + quote.seconds + " seconds with voice, music and end card. You have " + (balance >= 100_000 ? "no limit" : cost(balance)) + (balance >= 100_000 ? "." : " left.")}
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
                            ? item.doc.productOverlay ? "All shots ready" : "Your video is ready"
                            : item.status === "working"
                              ? "Making your video"
                              : "Render interrupted"}
                      </b>
                      <small>
                        {item?.status === "failed"
                          ? item.error
                          : item?.status === "working"
                            ? (item.doc.shots?.length ? item.doc.shots.filter(s=>s.blob).length+" of "+item.doc.shots.length+" shots saved. " : "")+"You can leave Studio and return here."
                            : item?.note?.startsWith("Previous shot restored.") ? item.note
                            : ""}
                      </small>
                    </div>
                    {item?.status === "ready" && (
                      <a className="chatAction" href={"#edit-" + item.id}>
                        Edit & export
                      </a>
                    )}
                    {item?.status === "failed" && balance < resume && (
                      <small>You need {cost(resume - balance)} more to resume.</small>
                    )}
                    {item?.status === "failed" && (
                      <button
                        className="chatAction"
                        disabled={disabled || balance < resume}
                        onClick={() => retry(item)}
                      >
                        Resume · {cost(resume)}
                      </button>
                    )}
                  </div>
                )}
                {item?.status === "ready" && !!item.doc.shots?.length && !item.doc.importedDemo && <><FinishedAd key={item.id} item={item} /><a className="chatAction" href={"#edit-"+item.id}>Open video editor</a></>}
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
                <div className="chatPicker" role="group" aria-label="Choose product photo">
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
              {(open || (!current && !!pack.photo)) && (
                <div className="chatFields">
                  <label>Product name
                    <input maxLength={60} disabled={disabled} placeholder="e.g. Body cream" value={pack.subject}
                      onChange={e => update({ subject: e.target.value })} />
                  </label>
                  <label>Offer or detail (optional)
                    <input maxLength={40} disabled={disabled} placeholder="Use a verified fact" value={pack.detail}
                      onChange={e => update({ detail: e.target.value })} />
                  </label>
                </div>
              )}
              {open && (
                <div className="chatFields">
                  <label>Import from a product URL
                    <input type="url" placeholder="https://…" disabled={disabled} value={url} onChange={e => link(e.target.value)} />
                  </label>
                  <button type="button" disabled={!url || disabled} onClick={() => read(url)}>Read page</button>
                </div>
              )}
              {source && (
                <details>
                  <summary>Review listing details</summary>
                  {source}
                </details>
              )}
              {!current && <div className="chatFields">
                <label>Audience (optional)
                  <input maxLength={100} disabled={disabled} placeholder="Who should see this ad?" value={audience} onChange={e => target(e.target.value)} />
                </label>
              </div>}
              <label className="briefLabel" htmlFor="adBrief">{current ? "Revise the ad" : "Product link or creative brief"}</label>
              <textarea
                id="adBrief"
                placeholder={
                  current
                    ? "Ask for a different hook, setting or camera move…"
                    : "Paste a product link or describe the audience, offer and action…"
                }
                value={text}
                maxLength={800}
                disabled={disabled}
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.nativeEvent.isComposing) {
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
                  aria-label={pack.photo ? "Change photo" : "Add photo"}
                  aria-expanded={picker}
                  title="Upload or choose a product"
                  onClick={() => pick(!picker)}
                >
                  {pack.photo ? <BlobImg id={pack.photo} alt="" /> : <span aria-hidden="true">＋</span>} {pack.photo ? "Change photo" : "Add photo"}
                </button>
                <button
                  type="button"
                  title="Review product or import a URL"
                  aria-expanded={open}
                  onClick={() => expand(!open)}
                >
                  {open ? "Hide details" : "Product details"}
                </button>
                <label>Ad type<select disabled={disabled} aria-label="Ad type" value={pack.adType ?? ""} onChange={e => update({ adType: e.target.value === "ugc" ? "ugc" : e.target.value === "video" ? "video" : undefined })}>
                  <option value="">Auto</option><option value="ugc">UGC ad</option><option value="video">Product video</option>
                </select></label>
                <label>Goal<select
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
                </select></label>
                <label>Language<select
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
                </select></label>
                <button
                  className="chatAction"
                  
                  aria-label={/https?:\/\//i.test(text) ? "Import product" : "Plan three storyboards"}
                  disabled={disabled || !!(current && !text.trim() && !changed)}
                >
                  { /https?:\/\//i.test(text) ? "Import product" : "Plan three storyboards" } <span aria-hidden="true">→</span>
                </button>
              </div>
            </form>
            <footer>
              <span>Import is free. Planning ideas uses 0 credits.</span>
              <span>9:16 · {pack.adType === "ugc" ? "30s UGC ad" : "Video ad"}</span>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
