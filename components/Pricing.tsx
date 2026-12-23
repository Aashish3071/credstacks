import { packs } from "@/lib/site";
import { Page, Questions } from "./Chrome";

const rows: [string, string, string][] = [
  ["Image ads", "20", "40 every month"],
  ["Short videos", "2", "8 every month"],
  ["Videos with AI footage", "None", "2 of the 8"],
];

const faqs = [
  { q: "Does each size count as an ad?", a: "No. One ad comes in story, feed and square sizes and counts once." },
  { q: "Will edits use up a pack?", a: "No. Changing the words, colours or photo of an ad is free, because nothing new is made." },
  { q: "When can I buy a pack?", a: "We don’t have a date yet. Packs will be paid in rupees through Razorpay, with GST included." },
];

export function Pricing() {
  return (
    <Page current="/pricing">
      <main>
        <header className="intro in">
          <span className="eyeline">Pricing</span>
          <h1>Make ads free with your photos</h1>
          <p>Use your own photo for a static ad or add a gentle zoom for video. Edit the headline and download different sizes at no cost. AI scenes and generated clips use your account allowance.</p>
          <a className="btn main" href="/signup">Create your account</a>
        </header>

        <section className="band" aria-labelledby="packs">
          <div className="in compare">
            <h2 id="packs">Planned packs</h2>
            <p className="sub">Not on sale yet. Prices include GST and may change before we open.</p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <td />
                    {packs.map((p) => (
                      <th key={p.name} scope="col">
                        {p.name}
                        <span className="price"><strong>{p.price}</strong> {p.per}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, starter, monthly]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{starter}</td>
                      <td>{monthly}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="in prose choices">
          <h2>Which pack would fit my campaign?</h2>
          <p>For a single product launch, the planned Starter pack would cover 20 image ads and two short videos. If you refresh offers every week, the Monthly pack would allow ten images and two videos per week over four weeks. Two of those eight videos could use AI footage.</p>
          <p>Need help choosing a format? <a className="more" href="/guides/photo-to-video-ad">Compare a photo zoom with an AI clip</a>.</p>
        </section>
        <Questions items={faqs} />
      </main>
    </Page>
  );
}
