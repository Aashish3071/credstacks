import { businesses } from "@/lib/samples";
import { Ad } from "./Ad";
import { Footer, JoinBand, Nav } from "./Chrome";

const shop = businesses[0];
const auto = businesses[1];

export function HowItWorks() {
  return (
    <>
      <header className="band page-top">
        <Nav current="/how-it-works" />
        <h1>From your website to finished ads</h1>
        <p>You set up your business once. After that, every new ad starts with a choice, not a blank box.</p>
      </header>
      <main>
        <ol className="walk band">
          <li>
            <div>
              <h2>1. Add your business</h2>
              <p>Paste your website link. We draft your name, logo, colours, fonts and tone of voice, and you correct anything we got wrong.</p>
              <p>No website? Upload your logo and photos, and pick your colours by hand.</p>
            </div>
            <div className="stage">
              <img src={shop.photo} alt="" width={572} height={676} />
              <dl>
                <div><dt>Name</dt><dd className="serif">Maru Leather</dd></div>
                <div><dt>Colours</dt><dd className="sw"><i style={{ background: "#4a2412" }} /><i style={{ background: "#b0622a" }} /><i style={{ background: "#fff3e4" }} /></dd></div>
                <div><dt>Tone</dt><dd>Warm, unhurried</dd></div>
              </dl>
            </div>
          </li>
          <li>
            <div>
              <h2>2. Choose what to promote</h2>
              <p>The choices fit your kind of business. Each one already knows its layout, its length and the way it should be worded.</p>
              <p>You add the facts, such as the price, the offer and the dates.</p>
            </div>
            <table className="goals">
              <tbody>
                {businesses.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">{b.type}</th>
                    <td>{b.goals.map((g) => g.label).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </li>
          <li>
            <div>
              <h2>3. Get the whole set</h2>
              <p>Each ad comes in the sizes for stories, feed posts and square placements, in English, Hinglish or Hindi.</p>
              <p>Videos are made the same way. An intro video uses your photos. A demo uses a clip you record on your phone, which we cut and caption.</p>
            </div>
            <div className="set">
              <figure><Ad business={auto} goal={0} size="9:16" /><figcaption>Story, English</figcaption></figure>
              <figure><Ad business={auto} goal={0} size="4:5" lang="hinglish" /><figcaption>Feed, Hinglish</figcaption></figure>
              <figure><Ad business={auto} goal={0} size="1:1" lang="hi" /><figcaption>Square, Hindi</figcaption></figure>
            </div>
          </li>
          <li>
            <div>
              <h2>4. Check, edit and download</h2>
              <p>Nothing is final until you say so. Click any part of an ad to change it, then download it and post it wherever you advertise.</p>
            </div>
            <ul className="checks">
              <li><b>Words</b>Click the text and type over it.</li>
              <li><b>Photo</b>Click it to replace, zoom or move it.</li>
              <li><b>Colours</b>Switch between your brand colours.</li>
              <li><b>Layout</b>Drag things where you want them.</li>
            </ul>
          </li>
        </ol>

        <section className="split band">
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
              <h3>Made with AI</h3>
              <ul>
                <li>Backgrounds and scenes around your photo</li>
                <li>Movement in videos</li>
                <li>A first draft of the words</li>
                <li>The voiceover</li>
              </ul>
            </div>
          </div>
          <p>Your logo, price and text are placed on the ad exactly as you gave them, not drawn by AI. Realistic AI scenes will carry an AI label.</p>
        </section>

        <section className="ready band">
          <h2>What to have ready</h2>
          <ul>
            <li>Your website link, or your logo if you don't have a site</li>
            <li>A few clear photos, taken in good light</li>
            <li>The price or offer you want to show</li>
            <li>For a demo video, a short phone clip</li>
          </ul>
        </section>

        <JoinBand />
      </main>
      <Footer />
    </>
  );
}
