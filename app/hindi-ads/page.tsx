import type { Metadata } from "next";
import { Page, Questions } from "@/components/Chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Make Instagram Ads in Hindi and Hinglish | ${site.name}`,
  description: "Turn a product photo into Instagram and Facebook ads in Hindi or Hinglish. See examples, copy a headline and learn how to set the language.",
};

// Layout examples drawn from the sample photo in public/home/bag. They are not AI generations.
const ads = [
  { file: "story", h: 1440, label: "Story in Hindi", note: "a new product", alt: "Story ad in Hindi for a leather bag: मिलिए लेदर बैग से, ₹3,499, अभी देखें" },
  { file: "feed", h: 1013, label: "Feed post in Hinglish", note: "a festival gift", alt: "Feed ad in Hinglish for a leather bag: Apnon ke liye leather bag, gift wrapped, Gift bhejein" },
  { file: "square", h: 810, label: "Square in Hindi", note: "a sale", alt: "Square ad in Hindi for a leather bag: 20% off, लेदर बैग, अब कम दाम में, ₹2,799 instead of ₹3,499" },
];

const lines = [
  { use: "New product", hi: "अब आपके लिए: लेदर बैग", hinglish: "Ab aapke liye: leather bag" },
  { use: "Sale", hi: "सिर्फ़ इस हफ़्ते: लेदर बैग", hinglish: "Sirf is hafte: leather bag" },
  { use: "Festival", hi: "इस त्योहार, तोहफ़े में लेदर बैग", hinglish: "Is tyohaar, gift karein leather bag" },
  { use: "Booking", hi: "आज ही बुक करें हेयर स्पा", hinglish: "Aaj hi book karein hair spa" },
];

const steps = [
  { title: "Add your product", text: "Open the Studio and choose Static ad. Add a clear photo, paste a product link or describe the ad you want." },
  { title: "Set the language", text: "Under More options, set Text and logo to Keep as editable layers, so you can correct the words later. Then open Copy and creative settings and type Hindi or Hinglish under Copy language. For a product video or UGC ad, use the Language list." },
  { title: "Pick a headline", text: "Choose Suggest 3 ideas to compare concepts and headlines, or write your own headline." },
  { title: "Generate and check", text: "Check the credit cost and generate the ad. Read every word and compare the product with your photo before you download." },
];

export default function HindiAds() {
  return (
    <Page>
      <main>
        <header className="intro in business-intro">
          <span className="eyeline">Hindi and Hinglish</span>
          <h1>Make Instagram ads in Hindi and Hinglish</h1>
          <p>Start with a product photo, link or prompt, set your language and generate an ad for Instagram or Facebook.</p>
          <a className="btn main" href="/signup">Make a Hindi ad</a>
        </header>

        <section className="band" aria-labelledby="examples">
          <div className="in">
            <h2 id="examples">One photo, two languages</h2>
            <p className="sub">Layout examples for Maru Leather, a sample business. The ads you generate will look different.</p>
            <ul className="set">
              <li>
                <img src="/home/bag/photo.jpg" alt="Tan leather bag on a workshop table, photographed on a phone" width={810} height={1440} loading="lazy" />
                <b>The photo</b>
                <span>Used in all three examples</span>
              </li>
              {ads.map((a) => (
                <li key={a.file}>
                  <img src={`/home/hindi/${a.file}.jpg`} alt={a.alt} width={810} height={a.h} loading="lazy" />
                  <b>{a.label}</b>
                  <span>{a.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="in two-col business-section" aria-labelledby="which">
          <h2 id="which">Hindi or Hinglish?</h2>
          <dl className="list">
            <div><dt>Hindi</dt><dd>A good choice when your customers read Hindi every day, and for festival wishes and local shops.</dd></div>
            <div><dt>Hinglish</dt><dd>Hindi written in English letters. A good choice when your customers message you that way.</dd></div>
            <div><dt>Not sure?</dt><dd>Make both from the same photo. Keep the offer the same and compare which one brings more orders or enquiries.</dd></div>
          </dl>
        </section>

        <section className="band" aria-labelledby="headlines">
          <div className="in two-col business-section">
            <h2 id="headlines">Headlines you can copy</h2>
            <dl className="list">
              {lines.map((l) => (
                <div key={l.use}><dt>{l.use}</dt><dd><span lang="hi">{l.hi}</span><br /><span lang="hi-Latn">{l.hinglish}</span></dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="in two-col business-section" aria-labelledby="steps">
          <h2 id="steps">How to make one</h2>
          <dl className="list">
            {steps.map((s, i) => <div key={s.title}><dt>{i + 1}. {s.title}</dt><dd>{s.text}</dd></div>)}
          </dl>
        </section>

        <Questions items={[
          { q: "Do I need a Hindi keyboard?", a: "Not for suggested headlines. You need one to type your own headline or product name in Hindi." },
          { q: "Do Hindi ads cost more?", a: "No. They use the same credits as English ads." },
          { q: "Can I change the Hindi wording?", a: "Yes, for free, if you kept the text as editable layers. If AI drew the words into the picture, a changed copy uses one credit. Ask someone who reads Hindi well to check the ad first." },
        ]} />
      </main>
    </Page>
  );
}
