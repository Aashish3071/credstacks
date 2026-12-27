import type { Metadata } from "next";
import { Page, Questions } from "@/components/Chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Make Instagram Ads in Hindi and Hinglish | ${site.name}`,
  description: "Turn a product photo into Instagram and Facebook ads in Hindi or Hinglish. See real examples, copy a headline and download free with your own photos.",
};

// Made in the studio's own designs from the sample photo in public/home/bag.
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
  { title: "Add your product", text: "Open the Studio and start a static ad. Add a clear photo and type the product name. For a Hindi ad, type the name in Hindi too." },
  { title: "Choose the language", text: "Set Language to Hindi or Hinglish. The headline and button change with it." },
  { title: "Pick a headline", text: "Choose what the ad is for, such as an offer or a festival. Use a suggested headline or write your own." },
  { title: "Check and download", text: "Read the words in the Story, feed and square sizes, then download the images." },
];

export default function HindiAds() {
  return (
    <Page>
      <main>
        <header className="intro in business-intro">
          <span className="eyeline">Hindi and Hinglish</span>
          <h1>Make Instagram ads in Hindi and Hinglish</h1>
          <p>Add a product photo, choose your language and get Story, feed and square ads. It is free with your own photos.</p>
          <a className="btn main" href="/signup">Make a Hindi ad</a>
        </header>

        <section className="band" aria-labelledby="examples">
          <div className="in">
            <h2 id="examples">One photo, two languages</h2>
            <p className="sub">Examples for Maru Leather, a sample business, using the Studio’s own designs.</p>
            <ul className="set">
              <li>
                <img src="/home/bag/photo.jpg" alt="Tan leather bag on a workshop table, photographed on a phone" width={810} height={1440} loading="lazy" />
                <b>The photo</b>
                <span>Where every ad starts</span>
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
          { q: "Do I need a Hindi keyboard?", a: "Not for the suggested headlines and buttons. You need one to type your product name or your own headline in Hindi." },
          { q: "Are Hindi ads free?", a: "Yes, when you use your own photo. AI scenes and clips use credits." },
          { q: "Can I change the Hindi wording?", a: "Yes. You can edit every line before you download. Ask someone who reads Hindi well to check it first." },
        ]} />
      </main>
    </Page>
  );
}
