"use client";

import { useState } from "react";
import { Page, Questions } from "./Chrome";
import { site } from "@/lib/site";
import { HeroPhone, samples } from "./HeroPhone";

const work = [
  ["Skincare", "Products", "Soft reset.", "/art0.webp"],
  ["Café", "Food", "Morning ritual", "/art1.webp"],
  ["Apparel", "Fashion", "Off duty", "/art2.webp"],
  ["Furniture", "Products", "Forma", "/art3.webp"],
  ["Hair studio", "Services", "Fresh cut", "/home/salon/photo.jpg"],
  ["Leather goods", "Fashion", "Carry on", "/home/bag/photo.jpg"],
  ["Breakfast", "Food", "First light", "/home/cafe/photo.jpg"],
  ["Test drives", "Services", "Take the wheel", "/home/car/photo.jpg"],
];

function Gallery() {
  const [filter, choose] = useState("All examples");
  const [more, expand] = useState(false);
  const all = filter === "All examples";
  const visible = all ? work.slice(0, more ? 8 : 4) : work.filter(item => item[1] === filter);
  return <section id="examples" className="gallery-home">
    <div className="gallery-title">
      <h2>Social ads with<br /><em>your signature.</em></h2>
      <button type="button" className="btn main" aria-expanded={all && more} onClick={() => { choose("All examples"); expand(!all || !more); }}>
        {all && more ? "Show fewer" : "Explore examples"} <Arrow />
      </button>
    </div>
    <div className="filters" role="group" aria-label="Example categories">
      {["All examples", "Products", "Food", "Fashion", "Services"].map(item =>
        <button type="button" key={item} aria-pressed={item === filter} onClick={() => { choose(item); expand(false); }}>{item}</button>)}
    </div>
    <div className="portfolio">
      {visible.map(([name,,line,src]) => <figure key={name}>
        <div className="poster"><img loading="lazy" src={src} alt={name + " campaign"} /><strong>{line}</strong></div>
        <figcaption>{name}</figcaption>
      </figure>)}
    </div>
    <small>Illustrative campaigns for fictional brands. <a className="more" href="/for">Ads by industry</a></small>
  </section>;
}

function Arrow() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12h19m-7-7 7 7-7 7" /></svg>;
}

function EditorSample() {
  const [title, write] = useState("A little more zest");
  const [button, label] = useState("Shop now");
  const [ink, colour] = useState("#103e19");
  return <section className="edit-sample">
    <h2>Design once. Get every size.</h2>
    <p>Try changing the headline below. Watch how it fits each placement.</p>
    <div className="desk">
      <div className="toolbar"><b>Citrus launch</b><button type="button" onClick={() => { write("A little more zest"); label("Shop now"); colour("#103e19"); }}>Reset</button></div>
      <div className="fields">
        <label>Headline<input maxLength={25} value={title} onChange={event => write(event.target.value)} /></label>
        <label>Button<input maxLength={14} value={button} onChange={event => label(event.target.value)} /></label>
        <div role="group" aria-label="Brand colour">{[["Forest","#103e19"],["Orange","#a73506"],["Navy","#102951"],["Black","#161616"]].map(([name,hex]) =>
          <button type="button" key={hex} aria-label={name} style={{background:hex}} aria-pressed={ink === hex} onClick={() => colour(hex)} />)}</div>
      </div>
      {["Feed 4:5","Story 9:16","Square 1:1"].map(format => <figure key={format}>
        <figcaption>{format}</figcaption>
        <div className="lemon" style={{color:ink}}><b>{title}</b>{button && <span style={{background:ink}}>{button}</span>}</div>
      </figure>)}
    </div>
  </section>;
}

function Product() {
  const [playing, play] = useState(false);
  return <section id="product" className="options-home">
    <div><h2>Image ads</h2><p>Keep the original shot or use AI to change the scene.</p>
      <div className="before-after"><img loading="lazy" src="/pair0.webp" alt="Liora bottle on grey" /><Arrow /><img loading="lazy" src="/art0.webp" alt="Example campaign on red" /></div>
    </div>
    <div><h2>Video ads</h2><p>Preview a slow zoom on a still photo.</p>
      <button type="button" className="motion-demo" aria-pressed={playing} aria-label={playing ? "Stop preview" : "Play preview"} onClick={() => play(!playing)}>
        <img loading="lazy" src="/pair1.webp" alt="Silver car on a mountain road" onAnimationEnd={() => play(false)} />
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M7 4v16l13-8z"}/></svg>
      </button>
    </div>
  </section>;
}

const questions = [
  { q: "What files can I download?", a: "Export PNG images. Video exports use MP4 or WebM depending on browser support. Download the sizes you need, then upload them to your social account or ads manager." },
  { q: "How do I turn a product link into a UGC ad?", a: "Choose UGC ad in Studio and paste a public product URL. Check the imported photo, confirm a product detail and review three storyboards. You can edit the script and see the credits needed before you render. If a store blocks imports, upload your photo directly." },
  { q: "Can I write ads in Hindi?", a: "Choose Hindi, Hinglish or English in the Studio. You can adjust the wording before you export." },
  { q: "Will AI change my product?", a: "Generated scenes can alter fine details. Check labels, colours and packaging against the original, or use the original photo when those details need to stay exact." },
];

export function Landing() {
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(0);
  return <Page>
    <main className="home in">
      <section className="opening-ad" data-sample={samples[shown].id}>
        <div className="pitch">
          <span className="eyeline">AI ad maker for Instagram and Facebook</span>
          <h1>One product.<br />More ways<br /><span>to sell it.</span></h1>
          <p>Turn a product photo or link into static ads, product videos and presenter-led UGC for Instagram and Facebook.</p>
          <a className="btn main" href="/studio">Create your first ad <Arrow /></a>
          <small>Free photo editor. AI generation uses credits.</small>
        </div>
        <div className="show">
            <HeroPhone paused={paused} shown={shown} onShow={setShown} />
            <div className="tabs" role="group" aria-label="Sample business">
              {samples.map((b, i) => (
                <button key={b.id} type="button" aria-pressed={i === shown} onClick={() => setShown(i)}>{b.type}</button>
              ))}
            </div>
            <button type="button" className="pause" aria-label={paused ? "Play the animation" : "Pause the animation"} onClick={() => setPaused(!paused)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} /></svg>
            </button>
          </div>
        </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, email: site.email, description: site.about, logo: site.url + "/logo.png" }) }} />
      <Gallery />
      <Product />
      <EditorSample />
      <section id="how" className="steps-home">
        <h2>How it works</h2>
        <ol>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h20v16H2z M2 17l6-6 5 5 3-3 6 6 M17 8a1 1 0 1 0 0 .1" /></svg><h3>Add your product</h3><p>Paste a listing or upload a clear photo. Check that the packaging matches the variant you sell.</p></li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5" /></svg><h3>Choose a direction</h3><p>Compare static layouts or review three video concepts and adjust the script for your audience.</p></li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4H3v17h17V11 M8 16l1-4 10-10 3 3-10 10z" /></svg><h3>Check the details</h3><p>Confirm the price, dates and call to action before you export.</p></li>
        </ol>
        <a href="/how-it-works" className="more">See the full walkthrough</a>
      </section>
      <section className="plans-home">
        <h2>Start creating for free.</h2>
        <div><article><h3>Free</h3><p>Use your own photos, add movement and download as many versions as you need.</p><a className="btn main" href="/signup">Start free</a></article>
        <article><h3>AI ads</h3><p>One credit makes one image. Videos use a few more. Monthly plans and recharges are coming soon.</p><a className="more" href="/pricing">See what each plan makes</a></article></div>
      </section>
      <Questions items={questions} />
      <section className="home-end"><h2>What are you promoting?</h2><a href="/studio" className="btn">Open Studio <Arrow /></a></section>
    </main>
  </Page>;
}
