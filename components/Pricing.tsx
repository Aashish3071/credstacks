import { packs } from "@/lib/site";
import { Footer, Nav, Page, Questions, StartBand } from "./Chrome";


const rows: [string, string, string][] = [
  ["Image ads", "20", "40 every month"],
  ["Short videos", "2", "8 every month"],
  ["Videos with AI footage", "Not included", "2 of the 8"],
  ["What you can promote", "One product or service", "Anything you sell or offer"],
];

const faqs = [
  { q: "What can I do for free today?", a: "Make, edit and download image ads and gently moving videos from your own photos, in every size and language." },
  { q: "What do AI pictures and clips cost?", a: "Full packs can use your account allowance when available. If you connect a provider key, check the estimate in Studio before generating. Your provider bills those requests." },
  { q: "Which pack will suit me?", a: "Starter, if you want to see how the ads do for one product or service. Monthly, if you promote several things or need new ads through the month." },
  { q: "Will edits use up my pack?", a: "No. Changing the words, colours, photo or position of things in an ad is free, because nothing new is generated." },
  { q: "When do packs go on sale?", a: "We don't have a date yet. We plan to take payments in rupees through Razorpay, with GST included in the price." },
];

export function Pricing() {
  return (
    <Page color="#faf9f6">
      <Nav current="/pricing" />
      <main>
        <header className="intro band">
          <h1>Start with your own photos</h1>
          <p>Create and export stills, photo animations and written creator briefs for free. AI generation is metered separately.</p>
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

        <section className="included band"><h2>What counts as one ad?</h2><p>One concept covers story, feed and square exports. Changing the text, layout or language is free. A new AI image or clip is a separate generation. The planned packs do not include talking presenters.</p></section>

        <div className="dark"><Questions items={faqs} /></div>
        <StartBand />
      </main>
      <Footer />
    </Page>
  );
}
