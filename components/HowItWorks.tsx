import { Page, Questions } from "./Chrome";

const steps = [
  {
    title: "Add a photo",
    text: "Upload a photo of a product, a dish, a car, your shop or your team. Phone photos are fine. Credstacks checks that the photo is clear enough before you start, and keeps it as it is unless you ask for an AI scene.",
  },
  {
    title: "Set up your brand once",
    text: "Add your business name, your logo and your main colour, and choose a typeface. If you add a logo first, the colour is taken from it. They are saved to your account, so every ad you make afterwards already looks like yours.",
  },
  {
    title: "Choose what the ad is for",
    text: "Pick a goal: introduce something, a sale or offer, a new arrival, a festival or gift, or a booking or visit. Credstacks writes a short headline and a button to match, so there is no prompt to write.",
  },
  {
    title: "Choose a look",
    text: "Use your photo as it is, or let AI place it in a new scene, such as a clean studio, morning light or your own kind of shop. For a short video, the photo can be brought to life with a slow camera move.",
  },
  {
    title: "Change anything",
    text: "Click any word to rewrite it, swap the photo, or change the colours and layout. Your changes carry across to every size, so you edit once instead of three times.",
  },
  {
    title: "Download and post",
    text: "Download each ad as a PNG image or an MP4 video, sized for stories and reels, feed posts and square posts. Everything you make stays in your library to reuse later.",
  },
];

const sizes: [string, string, string][] = [
  ["Story", "9:16, 1080 × 1920", "Instagram and Facebook stories, reels, WhatsApp status, YouTube Shorts"],
  ["Feed", "4:5, 1080 × 1350", "Instagram and Facebook feed posts"],
  ["Square", "1:1, 1080 × 1080", "Feed posts, marketplace listings, Google Business Profile"],
];

const faqs = [
  { q: "Do I need design skills?", a: "No. Each ad is laid out for you from your brand. You only check the words and the photo before you download." },
  { q: "Is the text on the ad written by AI?", a: "The headline starts from the goal you choose, and you can change every word. Text is set as real type, so prices and phone numbers stay exactly as you typed them." },
  { q: "What is the difference between an ad from my photo and an AI picture?", a: "An ad from your photo uses the photo exactly as you took it, and it's free. An AI picture places your subject in a new scene, which comes out of your account's allowance. AI can get small details wrong, so check it before you post." },
  { q: "Can Credstacks post the ads for me?", a: "Not yet. You download the files and post them yourself, or hand them to whoever runs your pages." },
  { q: "Can I use the ads for paid promotions?", a: "Yes. The sizes match what Meta and Google ask for, and you can use the files for boosted posts and paid campaigns." },
];

export function HowItWorks() {
  return (
    <Page current="/how-it-works">
      <main>
        <header className="intro in">
          <h1>How Credstacks works</h1>
          <p>Credstacks turns a photo you already have into ads in your brand’s colours, in the sizes each platform asks for. Here is everything that happens between the photo and the post.</p>
        </header>

        <section className="band" aria-labelledby="steps">
          <div className="in">
            <h2 id="steps">From photo to post in six steps</h2>
            <ol className="steps">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="in two-col" aria-labelledby="sizes">
          <div>
            <h2 id="sizes">Every size from one design</h2>
            <p className="sub">One ad comes in three sizes. Each one is laid out again for its shape, so nothing important is cropped off.</p>
          </div>
          <dl className="list">
            {sizes.map(([name, size, where]) => (
              <div key={name}><dt>{name} <span>{size}</span></dt><dd>{where}</dd></div>
            ))}
          </dl>
        </section>

        <section className="band" aria-labelledby="tips">
          <div className="in two-col">
            <div>
              <h2 id="tips">Taking a photo that works</h2>
              <p className="sub">The photo matters more than anything else. A clear phone photo beats a blurry professional one.</p>
            </div>
            <ul className="ticks">
              <li>Use daylight from a window or a doorway, and turn off overhead lights that cast hard shadows.</li>
              <li>Keep the whole subject in the frame, with a little space around it.</li>
              <li>Use a plain background, or one that shows where you work.</li>
              <li>Hold the phone steady and tap the subject to focus before you take the photo.</li>
              <li>Take a few angles. You can try each one and keep the best.</li>
            </ul>
          </div>
        </section>

        <section className="in two-col" aria-labelledby="who">
          <h2 id="who">Who it is for</h2>
          <div className="prose-in">
            <p>Credstacks is made for small and growing businesses that need fresh ads every week but don’t have a designer: shops selling online or in a market, car dealers and garages, salons and spas, cafés and restaurants, clinics, gyms, coaching classes and local services.</p>
            <p>If you can photograph what you sell, you can make ads for it. <a className="more" href="/for">See examples by business</a></p>
          </div>
        </section>

        <div className="band"><Questions items={faqs} /></div>

        <section className="end">
          <div className="in">
            <h2>Make your first ad</h2>
            <a className="btn main" href="/signup">Create your account</a>
          </div>
        </section>
      </main>
    </Page>
  );
}
