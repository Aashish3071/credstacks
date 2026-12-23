import { packs } from "@/lib/site";
import { Footer, JoinBand, Nav, Questions } from "./Chrome";


const rows: [string, string, string][] = [
  ["Image ads", "20", "40 every month"],
  ["Short videos", "2", "8 every month"],
  ["Videos with AI footage", "Not included", "2 of the 8"],
  ["What you can promote", "One product or service", "Anything you sell or offer"],
];

const faqs = [
  { q: "Which pack should I start with?", a: "Starter, if you want to see how the ads do for one product or service. Monthly, if you promote several things or need new ads through the month." },
  { q: "Is GST included?", a: "Yes. The prices on this page include GST." },
  { q: "Does the Starter pack renew?", a: "No. You pay once for one pack. The Monthly pack is the one that repeats." },
  { q: "Do edits use up my pack?", a: "No. Changing the words, colours, photo or position of things in an ad is free, because nothing new is generated." },
  { q: "What is AI footage?", a: "Most videos bring your own photos to life with movement, captions and a voiceover. Videos with AI footage also include short generated scenes, which cost more to make." },
  { q: "How will I pay?", a: "Payments aren't open yet. We plan to take them in rupees through Razorpay. Join the early access list and we'll email you when packs go on sale." },
];

export function Pricing() {
  return (
    <>
      <header className="band page-top">
        <Nav current="/pricing" />
        <h1>Pay per pack, in rupees</h1>
        <p>Choose a one-time pack or a monthly supply of ads. Prices may change before launch.</p>
      </header>
      <main>
        <section className="compare band" aria-label="Compare the packs">
          <table>
            <thead>
              <tr>
                <td>Launch pricing<br />GST included</td>
                {packs.map((p) => (
                  <th key={p.name} scope="col">
                    {p.name}
                    <p className="price"><strong>{p.price}</strong> {p.per}</p>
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
          <p className="included">Both packs include story, feed and square sizes, English, Hinglish and Hindi, and unlimited click-to-edit changes.</p>
        </section>

        <section className="counts band">
          <h2>How packs are counted</h2>
          <div>
            <dl>
              <dt>One image</dt>
              <dd>One ad idea, in all three sizes.</dd>
              <dt>One video</dt>
              <dd>One intro video of about 15 seconds, or one demo cut from your own clip.</dd>
              <dt>An edit</dt>
              <dd>Free, as many times as you like.</dd>
            </dl>
          </div>
        </section>

        <Questions items={faqs} />
        <JoinBand />
      </main>
      <Footer />
    </>
  );
}
