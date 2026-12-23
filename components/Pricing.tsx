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
          <h1>Free while we’re starting</h1>
          <p>Make and download ads from your own photos at no cost. Paid packs with more AI pictures and clips are planned.</p>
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

        <Questions items={faqs} />
      </main>
    </Page>
  );
}
