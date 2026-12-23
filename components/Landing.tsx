"use client";

import { useState } from "react";
import { Page, Questions } from "./Chrome";
import { HeroPhone, samples } from "./HeroPhone";

const steps = [
  { title: "Add a photo and your brand", text: "A photo of your product, shop or service. Your logo and colours are saved once and used in every ad." },
  { title: "Choose what to promote", text: "A launch, a sale, a booking or a festival offer. There are no prompts to write." },
  { title: "Change anything, then download", text: "Click the words, photo or colours to change them. Every size follows." },
];

const faqs = [
  { q: "Is it free?", a: "Ads made from your own photos are free, as many as you like. AI pictures and clips come out of your account’s allowance." },
  { q: "Will AI change my product?", a: "Not when you use your photo as it is. AI scenes can get details wrong, so check each ad before you post it." },
  { q: "What kind of business is it for?", a: "Anything you can photograph: products, food, cars, salons, clinics and local shops." },
  { q: "What do I need to start?", a: "An email address and one clear photo. A logo helps, but you can start without one." },
];

export function Landing() {
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(0);
  return (
    <Page>
      <main>
        <section className="hero in">
          <div>
            <h1>Turn everyday photos into ads ready to post</h1>
            <p>For shops, car dealers, salons, cafés and any business you can photograph. Add a photo and get story, feed and square ads in your brand’s colours, then change anything before you post.</p>
            <div className="acts">
              <a className="btn main" href="/signup">Make your first ad</a>
              <a className="btn" href="#how">See how it works</a>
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

        <Questions items={faqs} />

        <section className="end band">
          <div className="in">
            <h2>Try it with one photo</h2>
            <a className="btn main" href="/signup">Create your account</a>
          </div>
        </section>
      </main>
    </Page>
  );
}
