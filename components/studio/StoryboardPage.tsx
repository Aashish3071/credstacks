"use client";

import { useEffect, useRef, useState } from "react";
import { concepts, frames, projects } from "@/lib/studio/api";
import { checked, isUgc, madeFrom, sameAvatar, withScene } from "@/lib/studio/board";
import { lookIn } from "@/lib/studio/cinema";
import { shotCredits } from "@/lib/studio/credits";
import { direction, estimate, type Project } from "@/lib/studio/project";
import { goals, langs } from "@/lib/studio/recipes";
import type { Concept, Shot } from "@/lib/studio/story";
import { talks, viewLabels } from "@/lib/studio/ugc";
import { BlobImg } from "./BrandPage";
import { useAvatars } from "./AvatarLibrary";
import { FinishedAd } from "./FinishedAd";
import { Storyboard } from "./Storyboard";
import { go, useStudio } from "./Studio";

const reason = (e: unknown) => (e instanceof Error ? e.message : "Please try again.");
const credits = (n: number) => n + " credit" + (n === 1 ? "" : "s");
const MOST_MESSAGES = 12;

// One storyboard page for product videos and UGC ads. The engine has already picked an idea and written every scene,
// so Generate is the only thing anyone has to press. Everything else is there to change, not to fill in.
export function StoryboardPage({ account, id }: { account: boolean; id: string }) {
  const { items, left, addPack, retry, replaceShot, draft } = useStudio();
  const [p, show] = useState<Project | null>();
  const [error, fail] = useState("");
  const [work, busy] = useState("");
  const [open, setOpen] = useState(-1);
  const [scene, edit] = useState<Shot>();
  const [position, move] = useState(0);
  const [ask, setAsk] = useState("");
  const lock = useRef(false);
  const alert = useRef<HTMLParagraphElement>(null);
  const avatars = useAvatars();

  useEffect(() => {
    let gone = false;
    if (!account) { show(null); return; }
    projects().then((rows) => { if (!gone) show(rows.find((r) => r.id === id) ?? null); })
      .catch((e) => { if (!gone) { show(null); fail(reason(e)); } });
    return () => { gone = true; };
  }, [account, id]);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  if (p === undefined) return <p className="opening">Opening your storyboard…</p>;
  if (!p) return <div className="sbPage"><h1>Storyboard not found</h1>
    <p className="lead">{error || (account ? "It may have been made on another account." : "Sign in to see your storyboards.")}</p>
    <a className="btn" href="#library">Go to My ads</a></div>;

  const project = p;
  const { pack } = project;
  const ugc = isUgc(pack);
  const idea = project.concepts[project.selected];
  const item = madeFrom(project, items);
  const made = !!(item || project.item);
  const balance = left?.credit ?? 0;
  const quote = estimate(idea, balance);
  const cta = idea.cta ?? goals.find((g) => g.id === pack.goal)!.cta[pack.lang];
  const avatar = avatars.find((a) => a.choice.kind === "saved" ? a.choice.itemId === idea.reuse
    : a.choice.kind === "preset" ? !idea.reuse && a.choice.name === idea.creator
    : !idea.reuse && !idea.creator && a.choice.description === idea.presenter);

  async function run(label: string, job: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    busy(label);
    fail("");
    try { await job(); } catch (e) { fail(reason(e)); } finally { lock.current = false; busy(""); }
  }
  // Saved as soon as something changes, so the storyboard is the same on every device.
  async function save(next: Project) {
    const was = project;
    show(next);
    try { await projects({ ...next, updated: Date.now() }); }
    catch (e) { show(was); throw e; }
  }
  const change = (patch: Partial<Concept>) => ({ ...project,
    concepts: project.concepts.map((c, i) => (i === project.selected ? { ...c, ...patch } : c)) });

  function pick(i: number) {
    if (i === project.selected || made) return;
    setOpen(-1); edit(undefined);
    void run("Saving", () => save({ ...project, selected: i }));
  }
  function toggle(i: number) {
    fail("");
    if (open === i) { setOpen(-1); edit(undefined); return; }
    setOpen(i); move(i); edit(idea.shots[i]);
  }
  function keepScene() {
    if (!scene) return;
    try {
      const next = withScene(idea, pack, open, position, scene);
      setOpen(-1); edit(undefined);
      void run("Saving the scene", () => save(change(next)));
    } catch (e) { fail(reason(e)); }
  }
  function backToBrief() {
    draft.current = { ...pack, format: ugc ? "ugc" : "video", prompt: project.prompt ?? project.messages[0],
      look: lookIn(project.messages[0]), detail: project.facts ?? pack.detail, mode: project.mode, reuseStyle: project.reuseStyle,
      seconds: ugc ? undefined : quote.seconds > 22 ? 30 : 15 };
    go(ugc ? "ugc" : "video");
  }
  // Three new ideas from the same brief and the person's words. The avatar they chose stays.
  function rethink() {
    const words = ask.trim();
    if (!words) return;
    const messages = [...project.messages, words];
    if (messages.length > MOST_MESSAGES) return fail("Start a new brief from Studio to explore more ideas.");
    void run("Writing three new ideas", async () => {
      const ideas = await concepts(pack, direction(messages, idea), project.reuseStyle, ugc);
      if (ideas.length !== 3) throw Error("Couldn’t plan three new ideas. Try other words.");
      await save({ ...project, messages, concepts: sameAvatar(ideas, idea), selected: 0 });
      setAsk(""); setOpen(-1);
    });
  }
  function previews() {
    void run("Drawing scene previews", async () => {
      const story = checked(idea, pack);
      await save(change({ ...story, frames: await frames(pack, story) }));
    });
  }
  function generate() {
    if (!left?.on || quote.missing || made) return;
    void run("Starting your video", async () => {
      const story = checked(idea, pack);
      const ready = change(story);
      await save(ready);
      const [video] = await addPack({ ...pack, story }, project.id);
      if (!video) throw Error("This video was removed. Start a new one from Studio.");
      try { await save({ ...ready, item: video.id }); }
      catch { show({ ...ready, item: video.id }); }
    });
  }
  const price = (i: number) => item?.costs?.[i] ?? shotCredits(idea.shots, i, !!idea.presenter);
  const resume = (item?.failedShots ?? []).reduce((sum, i) => sum + price(i), 0);
  function again(i: number) {
    if (!item || balance < price(i) || !window.confirm("Film scene " + (i + 1) + " again for " + credits(price(i)) + "? The words and the other scenes stay the same.")) return;
    void run("Filming scene " + (i + 1) + " again", () => replaceShot(item, i));
  }

  function picture(i: number) {
    const shot = idea.shots[i];
    const id = idea.frames?.[i] ?? (i === idea.shots.length ? pack.photo : ugc && i === 0 ? idea.preview : ugc && talks(shot?.view) ? idea.holding : undefined);
    if (id) return <BlobImg key={id} id={id} alt="" />;
    if (ugc && shot && talks(shot.view)) {
      if (idea.creator && !idea.reuse) return <img src={"/studio/" + idea.creator + ".webp"} alt="" />;
      if (avatar?.picture) return avatar.picture;
    }
    if (shot && !ugc) return <Storyboard shot={shot} title={i ? "" : idea.title} />;
    return <BlobImg id={pack.photo} alt="" />;
  }
  const name = (s: Shot, i: number) => ugc ? (!i ? "Hook" : viewLabels[s.view ?? "speaker"]) : !i ? "Opening" : i === idea.shots.length - 1 ? "Last scene" : "Scene";
  const seconds = (i: number) => Math.round(item?.doc.shots?.[i]?.seconds ?? idea.shots[i].seconds);
  const state = (i: number) => item?.failedShots?.includes(i) ? " · Didn’t work" : item?.doc.shots?.[i]?.blob ? " · Ready" : item ? " · Filming" : "";

  return <div className="sbPage">
    <fieldset disabled={!!work}>
      <div>
        {!made && <button type="button" className="link sbBack" onClick={backToBrief}>← Change the brief</button>}
        <h1>{made ? pack.subject : "Your storyboard"}</h1>
        <p className="lead">{pack.subject} · {ugc ? "UGC ad" : "Product video"} · {quote.seconds} sec · 9:16{ugc ? " · Avatar: " + (avatar?.choice.name || idea.creator || "your description") : ""}
          {made ? "" : ". Nothing is charged until you press Generate."}</p>
      </div>

      {!made && <section aria-labelledby="sbIdeas">
        <h2 id="sbIdeas">We picked the first idea</h2>
        <p className="sbNote">Tap another if you like it more.</p>
        <div className="sbIdeas" role="group" aria-label="Ideas">{project.concepts.map((c, i) =>
          <button type="button" key={i} className="sbIdea" aria-pressed={i === project.selected} onClick={() => pick(i)}>
            <span className="sbThumb">{c.preview ? <BlobImg key={c.preview} id={c.preview} alt="" /> : ugc ? <BlobImg id={pack.photo} alt="" /> : <Storyboard shot={c.shots[0]} title={c.title} />}</span>
            <span><b>{c.title}</b><q>{c.shots[0].line ?? c.hook}</q>{c.plot}<small>{estimate(c, balance).seconds} sec · {credits(estimate(c, balance).credits)}</small></span>
          </button>)}
        </div>
      </section>}

      <section aria-labelledby="sbScenes">
        <h2 id="sbScenes">{made ? "Scenes" : "The scenes"}</h2>
        {!made && <p className="sbNote">Written for you. Change one only if you want to.</p>}
        <ol className="sbShots">
          {idea.shots.map((s, i) => <li key={i} className="sbShot">
            {made ? <div className="sbRow">
              <span className="sbThumb">{picture(i)}</span>
              <span><b>{i + 1}. {name(s, i)} · {seconds(i)} sec{state(i)}</b><q>{s.line ?? s.words}</q></span>
              {item?.status === "ready" && !!item.doc.shots?.[i]?.blob && !item.parentId &&
                <button type="button" className="link" disabled={balance < price(i)} onClick={() => again(i)}>Film again · {credits(price(i))}</button>}
            </div> : <button type="button" className="sbRow" aria-expanded={open === i} onClick={() => toggle(i)}>
              <span className="sbThumb">{picture(i)}</span>
              <span><b>{i + 1}. {name(s, i)} · {s.seconds} sec</b><q>{s.line ?? s.words}</q>{[s.camera, s.light].filter(Boolean).join(" · ")}</span>
              <em>{open === i ? "Close" : "Change"}</em>
            </button>}
            {open === i && scene && <div className="sbEdit">
              <div className="csFieldsRow">
                {(ugc || s.line !== undefined) && <label>What is said<textarea rows={3} maxLength={160} value={scene.line ?? ""} onChange={(e) => edit({ ...scene, line: e.target.value })} /></label>}
                {!ugc && <label>Words on screen<input maxLength={70} value={scene.words} onChange={(e) => edit({ ...scene, words: e.target.value })} /></label>}
                <label>What happens<textarea rows={3} maxLength={300} value={scene.action} onChange={(e) => edit({ ...scene, action: e.target.value })} /></label>
                <label>Where<input maxLength={300} value={scene.setting} onChange={(e) => edit({ ...scene, setting: e.target.value })} /></label>
                <label>Camera<input maxLength={300} value={scene.camera ?? ""} onChange={(e) => edit({ ...scene, camera: e.target.value })} /></label>
                <label>Light<input maxLength={300} value={scene.light ?? ""} onChange={(e) => edit({ ...scene, light: e.target.value })} /></label>
                {ugc && <label>Shot<select value={scene.view} onChange={(e) => edit({ ...scene, view: e.target.value as Shot["view"] })}>
                  {(["speaker", "in-hand", "application"] as const).map((v) => <option key={v} value={v}>{viewLabels[v]}</option>)}</select></label>}
                {ugc && <label>Length<select value={scene.seconds} onChange={(e) => edit({ ...scene, seconds: Number(e.target.value) })}>
                  {Array.from({ length: 9 }, (_, n) => <option key={n} value={n + 4}>{n + 4} sec</option>)}</select></label>}
                <label>Place<select value={position} onChange={(e) => move(Number(e.target.value))}>
                  {idea.shots.map((_, n) => <option key={n} value={n}>{n + 1}{n === 0 ? " · opening" : ""}</option>)}</select></label>
              </div>
              {ugc && <small>The scene lengths are adjusted so the ad stays 30 seconds.</small>}
              <div><button type="button" className="btn main" onClick={keepScene}>Save scene</button></div>
            </div>}
          </li>)}
          <li className="sbShot"><div className="sbRow">
            <span className="sbThumb"><BlobImg id={pack.photo} alt="" /></span>
            <span><b>End card · 3 sec</b>{ugc && !made
              ? <label>Button words<input maxLength={35} value={cta} onChange={(e) => show(change({ cta: e.target.value }))} onBlur={() => void run("Saving", () => save(project))} /></label>
              : <><q>{cta}</q>Your product, logo and colours from Brand</>}</span>
          </div></li>
        </ol>
      </section>

      {!made && <details className="csMore sbMore">
        <summary>More choices</summary>
        <div>
          <label className="sbAsk">Ask for new ideas<textarea rows={2} maxLength={800} value={ask} placeholder="e.g. Make it funnier, or show it at the beach"
            onChange={(e) => setAsk(e.target.value)} /></label>
          <button type="button" className="btn" disabled={!ask.trim()} onClick={rethink}>Write three new ideas · free</button>
          {ugc && <>
            <h3>Avatar</h3>
            <div className="csPicks">{avatars.map((a) => <button type="button" key={a.key} className="csPick" data-tall aria-pressed={a === avatar}
              onClick={() => void run("Saving", () => save(change({ presenter: a.choice.description, voice: a.choice.voice ?? idea.voice,
                creator: a.choice.kind === "preset" ? a.choice.name : undefined, reuse: a.choice.kind === "saved" ? a.choice.itemId : undefined,
                holding: undefined, frames: undefined, preview: undefined })))}>
              {a.picture ?? <span className="csBlank">Aa</span>}<b>{a.choice.name}</b><span className="csPickNote">{a.note}</span></button>)}
            </div>
            <div className="csFieldsRow">
              {!idea.reuse && <label>Voice<select value={idea.voice ?? "female"} onChange={(e) => void run("Saving", () => save(change({ voice: e.target.value as Concept["voice"] })))}>
                <option value="female">Female</option><option value="male">Male</option></select></label>}
              <label>How they talk<input maxLength={80} value={idea.delivery ?? "Conversational"} onChange={(e) => show(change({ delivery: e.target.value }))} onBlur={() => void run("Saving", () => save(project))} /></label>
            </div>
            <label className="csTick"><input type="checkbox" checked={idea.captions !== false} onChange={(e) => void run("Saving", () => save(change({ captions: e.target.checked })))} />Captions in {langs.find((l) => l.id === pack.lang)?.label}</label>
            <button type="button" className="btn" onClick={previews}>{idea.frames ? "Draw the previews again" : "Draw a preview of every scene"}</button>
            <small>Uses one free planning round. Previews are a guide; the video is filmed fresh.</small>
          </>}
          {idea.music !== undefined && <label className="sbAsk">Music<input maxLength={120} placeholder="No music" value={idea.music}
            onChange={(e) => show(change({ music: e.target.value }))} onBlur={() => void run("Saving", () => save(project))} /></label>}
        </div>
      </details>}

      {made && item?.status === "ready" && !!item.doc.shots?.length && !item.doc.importedDemo && <FinishedAd key={item.id} item={item} />}

      <div className="sbPay" role="status">
        {!made ? <>
          <div><b>{credits(quote.credits)}</b>{!account || !left?.on ? "Generating needs a Studio account." : left.confirm ? "Confirm your email to generate."
            : quote.missing ? "You need " + credits(quote.missing) + " more. This storyboard is saved." : "Comes back if the video fails."}</div>
          <button type="button" className="btn main" disabled={!left?.on || left.confirm || !!quote.missing} onClick={generate}>Generate video</button>
        </> : !item ? <div><b>Video removed</b>It was deleted from My ads.</div>
        : item.status === "working" ? <div><b>Making your video</b>{(item.doc.shots?.filter((s) => s.blob).length ?? 0) + " of " + idea.shots.length + " scenes ready. You can leave this page."}</div>
        : item.status === "failed" ? <>
          <div><b>Some scenes didn’t work</b>{item.error}{balance < resume ? " You need " + credits(resume - balance) + " more to finish." : ""}</div>
          <button type="button" className="btn main" disabled={balance < resume} onClick={() => retry(item)}>Finish · {credits(resume)}</button>
        </> : <>
          <div><b>Your video is ready</b>{item.note?.startsWith("Previous shot restored.") ? item.note : "Download it below or open the editor."}</div>
          <a className="btn main" href={"#edit-" + item.id}>Open in editor</a>
        </>}
      </div>
    </fieldset>
    {work && <p className="sbWait" role="status">{work}…</p>}
    {error && <p role="alert" tabIndex={-1} ref={alert}>{error}</p>}
  </div>;
}
