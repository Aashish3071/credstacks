"use client";

import { useState } from "react";
import { Page, Questions } from "./Chrome";
import { HeroPhone, samples } from "./HeroPhone";
import { uses } from "@/lib/uses";
import { site } from "@/lib/site";

const steps = [
  { title: "Add a photo and your brand", text: "A photo of your product, shop or service. Your logo and colours are saved once and used in every ad." },
  { title: "Choose what to promote", text: "A launch, a sale, a booking or a festival offer. There are no prompts to write." },
  { title: "Change anything, then download", text: "Click the words, photo or colours to change them. Every size follows." },
];

const makes = [
  { title: "Image ads", text: "Story, feed and square ads from one photo, with your logo, colours and a clear button." },
  { title: "Short videos", text: "A few seconds of motion from a still photo, such as a slow camera move, for reels and stories." },
  { title: "AI scenes", text: "Your product or dish placed in a clean studio, morning light or a festive setting, when the photo you have isn’t enough." },
  { title: "Full sets", text: "A launch, a sale or a festival in one go: matching ads in every size, ready for the week." },
];

const reasons = [
  { title: "Your real photo", text: "Ads start from what you actually sell, so customers see the real thing." },
  { title: "Your brand, every time", text: "Logo, colours and type are saved once and used in every ad." },
  { title: "Exact prices and details", text: "Words are set as type, not drawn by AI, so prices and phone numbers never come out garbled." },
  { title: "No prompts to write", text: "You choose a goal and a look. Credstacks does the layout and the wording." },
];

const faqs = [
  { q: "Is it free?", a: "Ads made from your own photos are free, as many as you like. AI pictures and clips come out of your account’s allowance." },
  { q: "Will AI change my product?", a: "Not when you use your photo as it is. AI scenes can get details wrong, so check each ad before you post it." },
  { q: "What kind of business is it for?", a: "Anything you can photograph: products, food, cars, salons, clinics and local shops." },
  { q: "What do I need to start?", a: "An email address and one clear photo. A logo helps, but you can start without one." },
  { q: "Where can I post the ads?", a: "Instagram, Facebook, WhatsApp status, YouTube Shorts, Google Business Profile and marketplaces. Each ad comes in the sizes they use." },
  { q: "Can I edit an ad after it is made?", a: "Yes. Click any word, the photo or the colours to change them, and every size updates together." },
];

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", name: site.name, url: site.url, email: site.email, logo: `${site.url}/icon.svg` },
    {
      "@type": "SoftwareApplication",
      name: site.name,
      url: site.url,
      applicationCategory: "DesignApplication",
      operatingSystem: "Web",
      description: site.description,
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

export function Landing() {
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(0);
  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <main>
        <section className="hero in">
          <div>
            <h1>Turn everyday photos into ads ready to post</h1>
            <p>For shops, car dealers, salons, cafés and any business you can photograph. Add a photo and get story, feed and square ads in your brand’s colours, then change anything before you post.</p>
            <div className="acts">
              <a className="btn main" href="/signup">Make your first ad</a>
              <a className="btn" href="/how-it-works">See how it works</a>
            </div>
            <p className="free">Free with your own photos. No card needed.</p>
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

        <section className="how band" id="how" aria-labelledby="how-title">
          <div className="in">
            <h2 id="how-title">How it works</h2>
            <ol>
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span aria-hidden="true">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="in two-col" aria-labelledby="make">
          <div>
            <h2 id="make">What you can make</h2>
            <p className="sub">Everything a small business posts in a week, from the photos already on your phone.</p>
          </div>
          <dl className="list">
            {makes.map((m) => <div key={m.title}><dt>{m.title}</dt><dd>{m.text}</dd></div>)}
          </dl>
        </section>

        <section className="band" aria-labelledby="for">
          <div className="in">
            <h2 id="for">Made for any business</h2>
            <p className="sub">The same few steps work whatever you sell. See what an ad set looks like for yours.</p>
            <ul className="cards">
              {uses.map((u) => (
                <li key={u.slug}>
                  <a href={`/for/${u.slug}`}>
                    <h3>{u.name[0].toUpperCase() + u.name.slice(1)}</h3>
                    <p>{u.ideas.slice(0, 3).map((i) => i.title).join(", ")}</p>
                  </a>
                </li>
              ))}
            </ul>
            <p className="after">Also clinics, gyms, coaching classes, hotels and local services. <a className="more" href="/for">All businesses</a></p>
          </div>
        </section>

        <section className="in two-col" aria-labelledby="why">
          <h2 id="why">Why it looks like your business, not a template</h2>
          <dl className="list">
            {reasons.map((r) => <div key={r.title}><dt>{r.title}</dt><dd>{r.text}</dd></div>)}
          </dl>
        </section>

        <div className="band"><Questions items={faqs} /></div>

        <section className="end">
          <div className="in">
            <h2>Try it with one photo</h2>
            <a className="btn main" href="/signup">Create your account</a>
          </div>
        </section>
      </main>
    </Page>
  );
}
