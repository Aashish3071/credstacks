import { businesses } from "@/lib/samples";
import { packs, site } from "@/lib/site";
import { Ad } from "./Ad";
import { AdDemo } from "./AdDemo";
import { AdEditor } from "./AdEditor";
import { EarlyAccessForm } from "./EarlyAccessForm";

const shop = businesses[0];

// One ad per business in the opening row, mixing the three layouts.
const row = [0, 1, 0, 2, 1, 0].map((goal, i) => ({ business: businesses[i], goal }));

const faqs = [
  { q: "Will it work for my kind of business?", a: "If you sell a product or a service, yes. Shops, car dealers and garages, spas, salons, clinics, cafés, gyms and other local businesses each get goals that fit them, such as a test drive, a check-up or a weekday offer." },
  { q: "Do I ever have to write a prompt?", a: "No. You choose what to promote from buttons. To change an ad, click the part you want to change and edit it right there." },
  { q: "Will it change my product, place or people?", a: "It's designed not to. Your own photos go into the ad, and AI is used for backgrounds and movement around them. You approve every ad before you use it." },
  { q: "I run a clinic. What about medical claims?", a: "Ads will use only the facts you give us. We won't invent results, guarantees or patient reviews. You should still check each ad against the rules for your profession." },
  { q: "What do I need to start?", a: "A website link and a few clear photos. If you don't have a website, you can upload your logo and pick your colours." },
  { q: "Will ads be marked as AI-made?", a: "Realistic AI scenes and footage will carry an AI label, in line with India's labelling rules." },
  { q: "Can I use it today?", a: "Not yet. We're building it now, and the early access list gets it first." },
];

// The stacked mark from the Credstacks logo, in the page's blue.
function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="12.5" y="1" width="27" height="11" rx="3.5" opacity=".35" />
      <rect x="6.5" y="14.5" width="27" height="11" rx="3.5" opacity=".65" />
      <rect x=".5" y="28" width="27" height="11" rx="3.5" />
    </svg>
  );
}

export function Landing() {
  return (
    <>
      <header className="band top">
        <nav aria-label="Main">
          <a className="brand" href="#start"><Mark />{site.name}</a>
          <a href="#try">Try it</a>
          <a href="#edit">Edit</a>
          <a href="#how">How it works</a>
          <a href="#pricing">Pricing</a>
          <a className="cta" href="#join">Get early access</a>
        </nav>
        <div className="hero" id="start">
          <h1>Ads that look like your business made them</h1>
          <div>
            <p>Add your website, logo and photos once. Choose what you want to promote, and get image and video ads for Instagram, Facebook and WhatsApp. No prompts to write, and you can edit any ad by clicking on it.</p>
            <EarlyAccessForm id="email-top" />
          </div>
        </div>
      </header>

      <main>
        <section className="row-wrap" aria-label="Sample ads for six kinds of business">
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

        <section className="edit band" id="edit">
          <div className="edit-head">
            <h2>Click anything to change it</h2>
            <p>Every ad stays editable. Click the headline and type. Click the photo to swap it. Drag things where you want them. This one works, so have a go.</p>
          </div>
          <AdEditor />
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
          </div>
          {packs.map((p) => (
            <article key={p.name}>
              <h3>{p.name}</h3>
              <p className="price"><strong>{p.price}</strong> {p.per}</p>
              <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </article>
          ))}
        </section>

        <section className="faq band">
          <h2>Questions</h2>
          <div>
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="join-band band" id="join">
          <h2>Be first to try it with your own business</h2>
          <EarlyAccessForm id="email-end" />
        </section>
      </main>

      <footer className="band">
        <b><Mark />{site.name}</b>
        <p>The businesses shown are made up, and their photos are AI-generated.</p>
      </footer>
    </>
  );
}
