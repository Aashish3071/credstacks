"use client";

import { useState } from "react";
import { Page, Questions } from "./Chrome";

import { HeroPhone, samples } from "./HeroPhone";
import { GuideLinks } from "./GuideLinks";

const angles = [
  ["Creator", "A woman holding a Zest can in the sun", "Show who the drink is for."],
  ["Action", "A chilled can surrounded by splashing water and oranges", "Make the flavour the first thing people notice."],
  ["Product", "A Zest can on a sunlit plinth beside an orange wedge", "Keep the packaging front and centre."],
];

const workflow = [
  ["Add a photo", "Upload a clear shot of your product and enter its name. Save your logo and colours for future ads."],
  ["Set the goal", "Choose what to promote, from a launch to a limited offer. Add the price or campaign details you want to include."],
  ["Edit and export", "Adjust the headline, crop and colours. Check each format, then download an image or a short video."],
];

const faqs = [
  { q: "Is it free?", a: "Ads made from your own photos are free, as many as you like. AI pictures and clips come out of your account’s allowance." },
  { q: "Will AI change my product?", a: "Not when you use your photo as it is. AI scenes can get details wrong, so check each ad before you post it." },
  { q: "What kind of business is it for?", a: "You can use photos of products, food, vehicles or a local business such as a salon or clinic." },
  { q: "Can I make a video from a still photo?", a: "Choose video and select Gentle movement to add a slow zoom to your original image. AI clips use a separate allowance when available." },
  { q: "Which ad sizes can I make?", a: "Preview a vertical Story (9:16), portrait feed post (4:5) or square post (1:1). Check your headline and product crop in each version before downloading." },
  { q: "Can I write ads in Hindi?", a: "Choose English, Hindi or Hinglish in the Studio. Review the headline and call to action for the way your customers speak." },
  { q: "Does Credstacks publish my ads?", a: "You download the creative and upload it to the channel you use. Audience, budget and scheduling stay in your advertising account." },
];


export function Landing() {
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(0);
  const [selected, select] = useState(0);
  return (
    <Page>
      <main>
        <section className="campaign in" data-sample={samples[shown].id} aria-labelledby="pitch">
          <div className="pitch">
            <span className="eyeline">AI ad maker</span>
            <h1 id="pitch">One photo.<br />A full set of ads<span>.</span></h1>
            <p>Make image and video ads for Instagram and Facebook from a photo of your product, showroom or service. Edit the words once and preview every size.</p>
            <a className="btn main" href="/studio">Create an ad <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12" /></svg></a>
            <small>Free with your own photos. No card needed.</small>
          </div>
          <div className="show">
            <HeroPhone paused={paused} shown={shown} onShow={setShown} />
            <p className="sample-note">{samples[shown].name} · {samples[shown].offer}</p>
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
        <section className="campaign in showcase" id="examples">
          <div className="pitch">
            <span className="eyeline">Campaign example</span>
            <h2>One product. Three angles.</h2>
            <p>For a new orange drink, what should people remember first? A creator holding the can puts the drink in context. A splash of citrus suggests the flavour. A clean pack shot helps shoppers recognise it on a shelf.</p>
            <p>Choose an example to compare the creative approaches. These are sample images for a fictional brand.</p>
            <a className="more" href="/guides/product-photo-ads">Plan a product photo ad</a>
          </div>
          <figure>
            <div className="frames" role="group" aria-label="Explore sample ad concepts">
              {angles.map(([name, alt], i) => (
                <button key={name} type="button" aria-label={name + " — " + alt}
                  aria-pressed={selected === i} onClick={() => select(i)}>
                  <span className="frame-photo" style={{backgroundPositionX: i * 50 + "%"}} />
                  <span className="frame-label">{name}</span>
                  <span className="frame-index" aria-hidden="true">0{i + 1}</span>
                </button>
              ))}
            </div>
            <figcaption aria-live="polite"><b>Sample ad</b> {angles[selected][2]}</figcaption>
          </figure>
        </section>
        <section className="process in" id="how">
          <h2>How it works</h2>
          <ol>{workflow.map(([title, detail], i) => (
            <li key={title}><h3><span>0{i+1}</span>{title}</h3><p>{detail}</p></li>
          ))}</ol>
        </section>
        <GuideLinks />
        <Questions items={faqs} />
      </main>
    </Page>
  );
}
