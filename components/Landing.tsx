import { businesses } from "@/lib/samples";
import { packs } from "@/lib/site";
import { Ad } from "./Ad";
import { AdDemo } from "./AdDemo";
import { Footer, JoinBand, Nav, Questions } from "./Chrome";
import { EarlyAccessForm } from "./EarlyAccessForm";

const shop = businesses[0];

// One ad per business, mixing the three layouts.
const row = [0, 1, 0, 2, 1, 0].map((goal, i) => ({ business: businesses[i], goal }));

const faqs = [
  { q: "Will it work for my kind of business?", a: "If you sell a product or a service, yes. Shops, car dealers and garages, spas, salons, clinics, cafés, gyms and other local businesses each get goals that fit them, such as a test drive, a check-up or a weekday offer." },
  { q: "Do I ever have to write a prompt?", a: "No. You choose what to promote from buttons, and you can change any ad by clicking on it." },
  { q: "Can I edit an ad after it's made?", a: "Yes. Click the words to type over them, click the photo to replace or move it, change the colours, or drag things where you want them. The other sizes pick up your new words, photo and colours." },
  { q: "Will it change my product, place or people?", a: "It's designed not to. Your own photos go into the ad, and AI is used for backgrounds and movement around them. You approve every ad before you use it." },
  { q: "I run a clinic. What about medical claims?", a: "Ads will use only the facts you give us. We won't invent results, guarantees or patient reviews. You should still check each ad against the rules for your profession." },
  { q: "What do I need to start?", a: "A website link and a few clear photos. If you don't have a website, you can upload your logo and pick your colours." },
  { q: "Will ads be marked as AI-made?", a: "Realistic AI scenes and footage will carry an AI label, in line with India's labelling rules." },
  { q: "Can I use it today?", a: "Not yet. We're building it now, and the early access list gets it first." },
];

export function Landing() {
  return (
    <>
      <header>
        <div className="band top"><Nav /></div>
        <div className="hero" id="start">
          <img src="/samples/hero.jpg" alt="A shop owner photographs a leather handbag with a phone" width={2048} height={1152} fetchPriority="high" />
          <div className="band">
            <h1>Ads for your business, without writing prompts</h1>
            <p>Add your website, logo and photos once. Choose what to promote, and get image and video ads you can edit with a click.</p>
            <EarlyAccessForm id="email-top" />
          </div>
        </div>
      </header>

      <main>
        <section aria-label="Sample ads for six kinds of business">
          <ul className="ads-row">
            {row.map(({ business, goal }) => (
              <li key={business.id}>
                <Ad business={business} goal={goal} size="4:5" />
                <span>{business.type}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="try band" id="try">
          <h2>Pick your business and see the ads change</h2>
          <AdDemo />
          <p className="note">Samples for made-up businesses, with AI-generated photos. Your ads will use your own.</p>
        </section>

        <section className="how band" id="how">
          <h2>Set up once. After that, just choose.</h2>
          <div className="steps">
            <article>
              <div className="stage">
                <img src={shop.photo} alt="" width={572} height={676} loading="lazy" />
                <dl>
                  <div><dt>Name</dt><dd className="serif">Maru Leather</dd></div>
                  <div><dt>Colours</dt><dd className="sw"><i style={{ background: "#4a2412" }} /><i style={{ background: "#b0622a" }} /><i style={{ background: "#fff3e4" }} /></dd></div>
                  <div><dt>Tone</dt><dd>Warm, unhurried</dd></div>
                </dl>
              </div>
              <h3>We learn your brand</h3>
              <p>Paste your website link. We draft your name, colours, fonts and tone, and you correct anything we got wrong.</p>
            </article>
            <article>
              <div className="stage picks">
                <ul>
                  <li>Product intro</li>
                  <li className="on">Sale</li>
                  <li>Gifting</li>
                  <li>New arrival</li>
                  <li>Festival</li>
                </ul>
              </div>
              <h3>You choose what to promote</h3>
              <p>Each goal already knows its layout, length and wording style. The choices match your kind of business.</p>
            </article>
            <article>
              <div className="stage out">
                <Ad business={shop} goal={1} size="4:5" />
                <Ad business={shop} goal={1} size="1:1" lang="hinglish" />
              </div>
              <h3>You get a ready set</h3>
              <p>Every size, in English, Hinglish or Hindi. Click any ad to change its words, photo or colours.</p>
            </article>
          </div>
          <p><a className="more" href="/how-it-works">See how it works, step by step</a></p>
        </section>

        <section className="videos band">
          <h2>Short videos, from what you already have</h2>
          <div>
            <article>
              <h3>Intro video</h3>
              <p>15 seconds from your photos: an opening line, what you offer, three reasons and how to book or buy. Voiceover and captions included.</p>
            </article>
            <article>
              <h3>Demo or walkthrough</h3>
              <p>Upload a phone clip of your product, showroom, salon or clinic. We cut it, caption it and add your branding.</p>
            </article>
          </div>
        </section>

        <section className="pricing band" id="pricing">
          <div>
            <h2>Pay per pack, in rupees</h2>
            <p>Planned launch prices, GST included. They may change before we open.</p>
            <p><a className="more" href="/pricing">Compare the packs</a></p>
          </div>
          {packs.map((p) => (
            <article key={p.name}>
              <h3>{p.name}</h3>
              <p className="price"><strong>{p.price}</strong> {p.per}</p>
              <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </article>
          ))}
        </section>

        <Questions items={faqs} />

        <JoinBand />
      </main>

      <Footer />
    </>
  );
}
