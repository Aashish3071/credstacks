"use client";

import { useState } from "react";
import { Page, Questions } from "./Chrome";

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
  { q: "What do I need to start?", a: "An email address and one clear photo. A logo helps, but you can start without one." },
];


export function Landing() {
  const [selected, select] = useState(0);
  return (
    <Page>
      <main>
        <section className="campaign in" aria-labelledby="pitch">
          <div className="pitch">
            <span className="eyeline">Image &amp; video ads</span>
            <h1 id="pitch">One product.<br />Three angles<span>.</span></h1>
            <p>Turn a product photo into a set of social ads. Try different scenes, edit the copy and export for Stories, feeds and Reels.</p>
            <a className="btn main" href="/studio">Create an ad <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12" /></svg></a>
            <small>Free with your own photos. No card needed.</small>
          </div>
          <figure id="examples">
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
        <Questions items={faqs} />
      </main>
    </Page>
  );
}