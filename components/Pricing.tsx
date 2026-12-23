import { businesses } from "@/lib/samples";
import { packs } from "@/lib/site";
import { Ad } from "./Ad";
import { Footer, Nav, Page, Questions, StartBand } from "./Chrome";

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
  { q: "What can I do for free today?", a: "Make, edit and download image ads and gently moving videos from your own photos, in every size and language." },
  { q: "What do AI pictures and clips cost?", a: "For now, you connect your own key from an AI service in the studio, and that service charges you directly. The studio shows a rough price before you make anything." },
  { q: "Which pack will suit me?", a: "Starter, if you want to see how the ads do for one product or service. Monthly, if you promote several things or need new ads through the month." },
  { q: "Will edits use up my pack?", a: "No. Changing the words, colours, photo or position of things in an ad is free, because nothing new is generated." },
  { q: "When do packs go on sale?", a: "We don't have a date yet. We plan to take payments in rupees through Razorpay, with GST included in the price." },
];

export function Pricing() {
  return (
    <Page color={spa.color}>
      <Nav current="/pricing" />
      <main>
        <header className="intro band">
          <h1>Free with your own photos</h1>
          <p>Create an account and make image ads and short videos from photos you already have. Packs that include AI pictures and clips come later.</p>
          <a className="btn main big" href="/signup">Create your account</a>
        </header>

        <section className="compare band">
          <h2>Planned packs</h2>
          <p>Not on sale yet. Prices include GST and may change before we open.</p>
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

        <section className="counts band dark">
          <div className="set">
            <figure><Ad business={spa} goal={0} size="9:16" /><figcaption>Story</figcaption></figure>
            <figure><Ad business={spa} goal={0} size="4:5" /><figcaption>Feed</figcaption></figure>
            <figure><Ad business={spa} goal={0} size="1:1" /><figcaption>Square</figcaption></figure>
          </div>
          <div>
            <h2>This counts as one image</h2>
            <p>One ad idea comes in all three sizes. You can edit it as many times as you like.</p>
          </div>
        </section>

        <div className="dark"><Questions items={faqs} /></div>
        <StartBand />
      </main>
      <Footer />
    </Page>
  );
}
