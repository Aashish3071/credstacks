import { businesses } from "@/lib/samples";
import { goals } from "@/lib/studio/recipes";
import { Ad } from "./Ad";
import { Footer, Nav, Page, StartBand } from "./Chrome";

const [shop, auto] = businesses;

export function HowItWorks() {
  return (
    <Page color={shop.color}>
      <Nav current="/how-it-works" />
      <main>
        <header className="intro band">
          <h1>From one photo to finished ads</h1>
          <p>You set up your business once. After that, every new ad starts with a choice, not a blank box.</p>
        </header>
        <ol className="walk band">
          <li>
            <div>
              <h2>Add your business</h2>
              <p>Type your business name, then add your logo and a few photos. We take your main colour from the logo, and you can change it.</p>
              <p>No logo? Your ads show your business name instead.</p>
            </div>
            <div className="shot kit wide">
              <img src={shop.photo} alt={shop.alt} width={572} height={676} />
              <div>
                <b className="serif">{shop.name}</b>
                <div><i style={{ background: "#4a2412" }} /><i style={{ background: "#b0622a" }} /><i style={{ background: "#fff3e4" }} /></div>
              </div>
            </div>
          </li>
          <li>
            <div>
              <h2>Choose what to promote</h2>
              <p>Pick a goal, such as a launch, a sale or a booking. We suggest headlines for it in English, Hinglish or Hindi.</p>
              <p>You add the facts, such as the price or the offer.</p>
            </div>
            <ol className="goals still">{goals.map((g, i) => <li key={g.id} className={i ? undefined : "on"}>{g.label}</li>)}</ol>
          </li>
          <li>
            <div>
              <h2>Get the whole set</h2>
              <p>Each ad comes in the sizes for stories, feed posts and square placements.</p>
              <p>Want a video? Your photo moves gently while the words slide in. Or let AI film a short clip from your photo.</p>
            </div>
            <div className="set">
              <figure><Ad business={auto} goal={0} size="9:16" /><figcaption>Story, English</figcaption></figure>
              <figure><Ad business={auto} goal={0} size="4:5" lang="hinglish" /><figcaption>Feed, Hinglish</figcaption></figure>
              <figure><Ad business={auto} goal={0} size="1:1" lang="hi" /><figcaption>Square, Hindi</figcaption></figure>
            </div>
          </li>
          <li>
            <div>
              <h2>Edit and download</h2>
              <p>Click any part of an ad to change it. Then download it and post it wherever you advertise.</p>
            </div>
            <dl className="checks">
              <div><dt>Words</dt><dd>Click the text and type over it.</dd></div>
              <div><dt>Photo</dt><dd>Click it to replace, zoom or move it.</dd></div>
              <div><dt>Colours</dt><dd>Use your brand colours or pick others.</dd></div>
              <div><dt>Layout</dt><dd>Drag things where you want them.</dd></div>
            </dl>
          </li>
        </ol>

        <section className="split band dark">
          <h2>What comes from you, and what AI makes</h2>
          <div>
            <div>
              <h3>From you</h3>
              <ul>
                <li>Photos of your product, place or team</li>
                <li>Your logo and colours</li>
                <li>Prices, offers and dates</li>
                <li>Any claim about results or quality</li>
              </ul>
            </div>
            <div>
              <h3>Made with AI, if you want it</h3>
              <ul>
                <li>New settings around your product</li>
                <li>Short video clips from your photo</li>
                <li>Headlines for a full pack of ads</li>
              </ul>
            </div>
          </div>
          <p>Your logo, price and words are placed on the ad as you gave them, not drawn by AI. AI pictures and clips need your own key from an AI service, which you add once in the studio.</p>
        </section>
        <StartBand />
      </main>
      <Footer />
    </Page>
  );
}
