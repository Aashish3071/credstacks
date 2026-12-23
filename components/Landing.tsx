"use client";

import { useEffect, useState } from "react";
import { businesses, langs, type Lang } from "@/lib/samples";
import { Ad } from "./Ad";
import { AdSlider } from "./AdSlider";
import { Footer, Nav, Page, Questions, StartBand } from "./Chrome";
import { HeroPhone } from "./HeroPhone";

const [shop, auto, , salon, clinic] = businesses;

const faqs = [
  { q: "Will it work for my kind of business?", a: "If you sell a product or a service, yes. It suits shops, car dealers and garages, spas, salons, clinics, cafés, gyms and other local businesses." },
  { q: "Do I ever have to write a prompt?", a: "No. You choose what to promote from buttons, and you can change any ad by clicking on it." },
  { q: "Is it free?", a: "Ads made from your own photos are free, including short videos where your photo moves gently. New AI pictures and clips use your own key from an AI service, and that service charges you directly." },
  { q: "Can I edit an ad after it's made?", a: "Yes. Click the words to type over them, click the photo to replace or move it, change the colours, or drag things where you want them. The other sizes pick up your new words, photo and colours." },
  { q: "Will it change my product, place or people?", a: "Not if you use your own photo as it is. AI pictures put your product in a new setting and can get details wrong, so check each one before you post it." },
  { q: "I run a clinic. What about medical claims?", a: "Add only facts you can support, and check each ad against the rules for your profession before you post it." },
  { q: "What do I need to start?", a: "An email address and a clear photo. A logo helps, but you can start with just your business name." },
];

export function Landing() {
  const [business, setBusiness] = useState(auto);
  const [goal, setGoal] = useState(0);
  const [lang, setLang] = useState<Lang>("en");
  const [paused, setPaused] = useState(false);
  // Stops changing by itself once someone chooses.
  const [chosen, setChosen] = useState(false);

  useEffect(() => {
    if (chosen || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden) setBusiness((b) => businesses[(businesses.indexOf(b) + 1) % businesses.length]);
    }, 5000);
    return () => clearInterval(t);
  }, [chosen, paused]);

  const pick = (b: typeof business) => {
    setBusiness(b);
    setGoal(0);
    setChosen(true);
  };
  const tabs = (
    <div className="tabs" role="group" aria-label="Kind of business">
      {businesses.map((b) => (
        <button key={b.id} type="button" aria-pressed={b === business} onClick={() => pick(b)}>{b.type}</button>
      ))}
    </div>
  );

  return (
    <Page color={business.color}>
      <Nav />
      <main>
        <section className="hero band">
          <div className="lede">
            <h1>Ads that look like your business</h1>
            <p>Add your logo, colours and photos once. Pick what to promote and get image and video ads, ready to edit and post.</p>
            <div className="acts">
              <a className="btn main big" href="/signup">Make your first ad</a>
              <a className="btn big" href="/how-it-works">See how it works</a>
            </div>
          </div>
          <HeroPhone business={business} paused={paused} />
          <div className="turn">
            {tabs}
            <button type="button" className="pause" aria-label={paused ? "Play motion" : "Pause motion"} onClick={() => setPaused(!paused)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} /></svg>
            </button>
          </div>
        </section>

        <AdSlider />

        <section className="pick band" id="try">
          <div>
            <h2>Pick a goal. Get the set.</h2>
            <p>Try it with a sample business. Yours will use your own photos and words.</p>
            {tabs}
            <div className="goals" role="group" aria-label="What to promote">
              {business.goals.map((g, i) => (
                <button key={g.label} type="button" aria-pressed={i === goal} onClick={() => { setGoal(i); setChosen(true); }}>{g.label}</button>
              ))}
            </div>
            <div className="langs" role="group" aria-label="Language">
              {langs.map((l) => <button key={l.id} type="button" lang={l.id === "hi" ? "hi" : undefined} aria-pressed={l.id === lang} onClick={() => { setLang(l.id); setChosen(true); }}>{l.label}</button>)}
            </div>
          </div>
          <div className="trio">
            <Ad key={`${business.id}${goal}`} business={business} goal={goal} lang={lang} size="9:16" moving />
            <Ad business={business} goal={goal} lang={lang} size="4:5" />
            <Ad business={business} goal={goal} lang={lang} size="1:1" />
          </div>
        </section>

        <section className="how band dark">
          <h2>Set up once, then just choose</h2>
          <ul>
            <li>
              <div className="shot kit">
                <b className="serif">{shop.name}</b>
                <div><i style={{ background: "#4a2412" }} /><i style={{ background: "#b0622a" }} /><i style={{ background: "#fff3e4" }} /></div>
              </div>
              <h3>Add your brand</h3>
              <p>Your logo, colours and photos, used in every ad.</p>
            </li>
            <li>
              <div className="shot">
                <ol className="goals still">{clinic.goals.map((g, i) => <li key={g.label} className={i ? undefined : "on"}>{g.label}</li>)}</ol>
              </div>
              <h3>Choose what to promote</h3>
              <p>A launch, a sale, a booking, a festival. No prompts to write.</p>
            </li>
            <li>
              <div className="shot"><Ad business={salon} goal={1} size="4:5" /></div>
              <h3>Edit and download</h3>
              <p>Click the words, photo or colours to change them, in every size.</p>
            </li>
          </ul>
        </section>

        <div className="dark"><Questions items={faqs} /></div>
        <StartBand />
      </main>
      <Footer />
    </Page>
  );
}
