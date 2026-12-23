import { Footer, Nav, Page, StartBand } from "./Chrome";
import { businesses } from "@/lib/samples";
import { Ad } from "./Ad";

const steps = [
  ["Start with a reference", "Choose a clear photo with the whole product visible. Add a logo and colours in Brand kit if you want to reuse them."],
  ["Choose the output", "Make a still, animate your photo or request an AI clip. For a creator-led shoot, draft a script and camera directions in Creator brief. That tool exports a written plan."],
  ["Set the message", "Pick a goal and enter the real offer. For image and video overlays, choose English, Hindi or Hinglish. Replace any suggested headline with your own."],
  ["Review and export", "Check the label, details, price and crop. Edit individual elements, then download each placement as PNG or MP4. Your work stays in the library."],
];

export function HowItWorks() {
  return <Page color="#faf9f6">
    <Nav current="/how-it-works" />
    <main>
      <header className="intro band"><small className="kicker">Studio guide</small><h1>From a photo to an ad</h1><p>Follow a sample campaign from the original photo to the final feed placement.</p></header>
      <div className="guide band">
        <ol>{steps.map(([name,description])=><li key={name}><h2>{name}</h2><p>{description}</p></li>)}</ol>
        <figure className="comparison">
          <img src={businesses[0].photo} alt={businesses[0].alt} />
          <Ad business={businesses[0]} size="4:5" goal={1} />
          <figcaption>Original photo</figcaption><figcaption>Feed ad · 4:5</figcaption>
        </figure>
      </div>
      <StartBand />
    </main><Footer />
  </Page>;
}
