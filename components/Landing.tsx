"use client";

import { useState } from "react";
import { businesses, langs, type Lang } from "@/lib/samples";
import { Ad, type Size } from "./Ad";
import { Footer, Nav, Page, Questions } from "./Chrome";

const formats: [Size, string][] = [["9:16","Story"],["4:5","Feed"],["1:1","Square"]];
const questions = [
  { q: "What can I make with one photo?", a: "Use the photo as it is for a still ad or a six-second motion ad. With AI enabled, you can also request a new setting or a short generated clip. Check the result against your original before publishing." },
  { q: "Can I use a creator in my video?", a: "You can write a creator brief and export the script and shot list. Generating a speaking presenter from that brief is planned. The creator on this page is an AI-generated concept still." },
  { q: "What does a full pack include?", a: "A full pack uses one photo to make three image ads with an optional clip. It requires an account and an available allowance or connected AI provider. You can edit each result separately." },
  { q: "Can I edit the copy and sizes?", a: "Change the words, photo, layout and colours before exporting. Review the crop in each size. Editing an existing design does not start a new AI generation." },
];

export function Landing() {
  const [index, pick] = useState(1);
  const [goal, setGoal] = useState(0);
  const [lang, setLang] = useState<Lang>("en");
  const [size, setSize] = useState<Size>("4:5");
  const [motion, setMotion] = useState(false);
  const b = businesses[index];
  return <Page color="#faf9f6">
    <Nav />
    <main>
      <section className="cover band">
        <div>
          <small className="kicker">Credstacks Studio</small>
          <h1>One product.<br />More ways to <em>show it.</em></h1>
          <p>Turn a product photo into a short video or an editable image ad. Plan a creator shoot with a script and shot list.</p>
          <div className="actions"><a className="btn main" href="/studio#new-video">Create a video ↗</a><a className="more" href="#try">Try a sample</a></div>
        </div>
        <figure className="contact">
          <img src="/samples/crescent.jpg" width={1536} height={1024} fetchPriority="high" alt="A red travel cup in a reference photo, a creator portrait and a studio product shot" />
          <figcaption><span>01 / Reference</span><span>02 / Creator</span><span>03 / Product</span></figcaption>
          <small>Concept stills · AI-generated examples</small>
        </figure>
      </section>
      <section className="routes band" aria-label="Studio tools">
        <a href="/studio#new-video"><b>Product video ↗</b><span>Animate a still or direct an AI clip.</span></a>
        <a href="/studio#brief"><b>Creator brief ↗</b><span>Write the hook, demo and closing line.</span></a>
        <a href="/studio#new-image"><b>Image ad ↗</b><span>Set your offer, style and format.</span></a>
      </section>
      <section className="lab band" id="try">
        <div>
          <h2>Preview an ad</h2>
          <p>Choose a sample business and see how the same offer fits different placements.</p>
          <div className="selects">
            <label>Business<select value={index} onChange={e => {pick(+e.target.value); setGoal(0);}}>{businesses.map((v,i)=><option value={i} key={v.id}>{v.type}</option>)}</select></label>
            <label>Goal<select value={goal} onChange={e=>setGoal(+e.target.value)}>{b.goals.map((g,i)=><option key={g.label} value={i}>{g.label}</option>)}</select></label>
          </div>
          <div className="segments" role="group" aria-label="Language">{langs.map(l=><button type="button" key={l.id} aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.label}</button>)}</div>
          <div className="segments" role="group" aria-label="Placement">{formats.map(([id,label])=><button type="button" key={id} aria-pressed={size===id} onClick={()=>setSize(id)}>{label} {id}</button>)}</div>
          <div className="demo-actions"><button type="button" aria-pressed={motion} onClick={() => setMotion(!motion)}>{motion ? "Show still" : "Preview motion"}</button>
            <a className="more" href={motion ? "/studio#new-video" : "/studio#new-image"}>Use your own photo →</a></div>
        </div>
        <div className="proof"><Ad key={b.id+goal+lang+size} business={b} goal={goal} lang={lang} size={size} moving={motion}/></div>
      </section>
      <Questions items={questions} />
    </main>
    <Footer />
  </Page>;
}
