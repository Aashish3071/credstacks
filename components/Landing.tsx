import { brands } from "@/lib/samples";
import { packs, site } from "@/lib/site";
import { Ad, type Format, type Size } from "./Ad";
import { AdDemo } from "./AdDemo";
import { EarlyAccessForm } from "./EarlyAccessForm";

const [snack, candle, pet] = brands;

const steps = [
  { title: "Add your brand once", text: "Paste your website link. We draft your logo, colours, tone and products, and you correct anything we got wrong." },
  { title: "Tap a product and a goal", text: "Launch, offer, festival or a plain shop photo. Each goal already knows its layout, length and wording style." },
  { title: "Download a ready pack", text: "Get every size, named so you can load it into Ads Manager and see which idea works." },
];

const formats: { brand: typeof snack; format: Format; size: Size; title: string; text: string }[] = [
  { brand: pet, format: "benefits", size: "4:5", title: "Benefit callouts", text: "Three reasons to buy, pointed at the product." },
  { brand: candle, format: "offer", size: "4:5", title: "Offers", text: "Old price, new price, both exactly as you typed them." },
  { brand: snack, format: "festival", size: "4:5", title: "Festival ads", text: "Holi, Diwali, Eid, Christmas and sale days." },
  { brand: candle, format: "plain", size: "4:5", title: "Shop photos", text: "Clean white backgrounds for marketplace listings." },
];

const faqs = [
  { q: "Do I ever have to write a prompt?", a: "No. You choose from buttons, and changes are buttons too: a different hook, a cleaner background, a Hindi version." },
  { q: "Will it change how my product looks?", a: "It's designed not to. Your own photo goes into the ad, instead of asking AI to redraw the product. In videos with AI footage, you approve the clip before you use it." },
  { q: "What do I need to start?", a: "A website link and a few clear product photos. If you don't have a website, you can upload your logo and pick your colours." },
  { q: "Which languages will ads come in?", a: "English, Hinglish and Hindi first. Hindi is set in real fonts, so the spelling stays as written." },
  { q: "Will ads be marked as AI-made?", a: "Realistic AI scenes and footage will carry an AI label, in line with India's labelling rules." },
  { q: "Can I use it today?", a: "Not yet. We're building it now, and the early access list gets it first." },
];

export function Landing() {
  return (
    <>
      <header className="hero band">
        <nav aria-label="Main">
          <a className="brand" href="#start">{site.name}</a>
          <a href="#how">How it works</a>
          <a href="#formats">What you get</a>
          <a href="#pricing">Pricing</a>
          <a className="cta" href="#join">Get early access</a>
        </nav>
        <div className="hero-grid" id="start">
          <div className="pitch">
            <h1>Add your brand once. Tap to make ads.</h1>
            <p>Turn a website link and a few product photos into image and video ads for Instagram, Facebook and marketplaces. You pick a product and a goal. There's no prompt to write.</p>
            <EarlyAccessForm id="email-top" />
          </div>
          <AdDemo />
        </div>
      </header>

      <main>
        <section className="how band" id="how">
          <h2>Three steps, and the first one happens once</h2>
          <ol>
            {steps.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="layers band">
          <div className="lede">
            <h2>AI makes the scene. It doesn't touch your product or price.</h2>
            <p>Many AI ads go wrong on the label, the logo or the price. We build each ad in layers, so the parts that must be right come straight from you.</p>
          </div>
          <div className="sum">
            <figure>
              <Ad brand={pet} format="offer" size="4:5" only="scene" />
              <figcaption><b>Scene</b> Made by AI</figcaption>
            </figure>
            <figure>
              <Ad brand={pet} format="offer" size="4:5" only="product" />
              <figcaption><b>Product</b> Your own photo</figcaption>
            </figure>
            <figure>
              <Ad brand={pet} format="offer" size="4:5" only="text" />
              <figcaption><b>Words and price</b> Set exactly, in your font</figcaption>
            </figure>
            <figure className="total">
              <Ad brand={pet} format="offer" size="4:5" />
              <figcaption><b>Finished ad</b> Change the words any time, free</figcaption>
            </figure>
          </div>
        </section>

        <section className="formats band" id="formats">
          <h2>What comes in a pack</h2>
          <div className="shelf">
            {formats.map((f) => (
              <figure key={f.title}>
                <Ad brand={f.brand} format={f.format} size={f.size} />
                <figcaption><b>{f.title}</b> {f.text}</figcaption>
              </figure>
            ))}
          </div>
          <div className="videos">
            <div>
              <h3>Product intro video</h3>
              <p>15 seconds, built from your photos: a hook, the product, three benefits and the offer. Voiceover and captions included.</p>
            </div>
            <div>
              <h3>Demo video</h3>
              <p>Upload a phone clip or screen recording. We cut it, caption it and brand it, so people see your real product working.</p>
            </div>
          </div>
        </section>

        <section className="pricing band" id="pricing">
          <div className="lede">
            <h2>Pay per pack, in rupees</h2>
            <p>Planned launch prices, GST included. They may change before we open.</p>
          </div>
          <div className="packs">
            {packs.map((p) => (
              <article key={p.name}>
                <h3>{p.name}</h3>
                <p className="price"><strong>{p.price}</strong> {p.per}</p>
                <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </article>
            ))}
          </div>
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
          <h2>Be first to try it with your own product</h2>
          <EarlyAccessForm id="email-end" />
        </section>
      </main>

      <footer className="band">
        <b>{site.name}</b>
        <p>Chatak, Sanjh and Bholu are made-up brands, drawn for this page.</p>
      </footer>
    </>
  );
}
