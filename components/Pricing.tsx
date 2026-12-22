import { businesses } from "@/lib/samples";
import { packs } from "@/lib/site";
import { Ad } from "./Ad";
import { Footer, JoinBand, Nav, Questions } from "./Chrome";

const spa = businesses.find((b) => b.id === "spa")!;

const rows: [string, string, string][] = [
  ["Image ads", "20", "40 every month"],
  ["Short videos", "2", "8 every month"],
  ["Videos with AI footage", "Not included", "2 of the 8"],
  ["What you can promote", "One product or service", "Anything you sell or offer"],
  ["Sizes", "Story, feed and square", "Story, feed and square"],
  ["Languages", "English, Hinglish, Hindi", "English, Hinglish, Hindi"],
  ["Click-to-edit", "Included", "Included"],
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
        <p>These are our planned launch prices, with GST included. They may change before we open.</p>
      </header>
      <main>
        <section className="compare band" aria-label="Compare the packs">
          <table>
            <thead>
              <tr>
                <td />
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
        </section>

        <section className="counts band">
          <div className="set">
            <figure><Ad business={spa} goal={0} size="9:16" /><figcaption>Story</figcaption></figure>
            <figure><Ad business={spa} goal={0} size="4:5" /><figcaption>Feed</figcaption></figure>
            <figure><Ad business={spa} goal={0} size="1:1" /><figcaption>Square</figcaption></figure>
          </div>
          <div>
            <h2>This counts as one image</h2>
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
