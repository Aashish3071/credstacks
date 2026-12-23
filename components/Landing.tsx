import { AdDemo } from "./AdDemo";
import { Footer, JoinBand, Nav, Questions } from "./Chrome";
import { HeroStack } from "./HeroStack";
import { EarlyAccessForm } from "./EarlyAccessForm";

const faqs = [
  { q: "Will it work for my kind of business?", a: "If you sell a product or a service, yes. Shops, car dealers and garages, spas, salons, clinics, cafés, gyms and other local businesses each get goals that fit them, such as a test drive, a check-up or a weekday offer." },
  { q: "Do I ever have to write a prompt?", a: "No. Choose a goal from buttons, and you can change any ad by clicking on it." },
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
          <HeroStack />
          <div className="band">
            <h1>Ads for your business, <em>without writing prompts</em></h1>
            <p>Add your website, logo and photos once. Choose what to promote, and get image and video ads you can edit with a click.</p>
            <EarlyAccessForm id="email-top" />
          </div>
        </div>
      </header>

      <main>
        <section className="try band" id="try">
          <h2>Try a sample ad</h2>
          <AdDemo />
          <p className="note">Sample ads use fictional businesses and AI-generated photos.</p>
        </section>

        <section className="how band" id="how">
          <h2>From brand to finished ad</h2>
          <div className="steps">
            <article>
              <h3>Set up your brand</h3>
              <p>Paste your website link. We draft your name, colours, fonts and tone, and you correct anything we got wrong.</p>
            </article>
            <article>
              <h3>Choose a goal</h3>
              <p>Promote a sale, a new service or a test drive. The layout and wording follow your choice.</p>
            </article>
            <article>
              <h3>Edit and export</h3>
              <p>Adjust the copy, photo and colours, then download story, feed and square versions.</p>
            </article>
          </div>
          <p><a className="more" href="/how-it-works">See how it works, step by step</a></p>
        </section>

        <section className="videos band">
          <h2>Two ways to make a video</h2>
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

        <Questions items={faqs} />

        <JoinBand />
      </main>

      <Footer />
    </>
  );
}
