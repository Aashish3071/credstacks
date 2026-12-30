import { site } from "@/lib/site";
import { buys, CREDIT_MEANING, plans, prices, recharges, rupees } from "@/lib/studio/credits";
import { Page, Questions } from "./Chrome";

const audiences: Record<string, string> = {
  starter: "For one shop that needs image ads and product videos.",
  growth: "For brands that want people in their ads.",
  pro: "For regular campaigns and new stock.",
  agency: "For agencies and teams making ads for several brands.",
};

export function Pricing() {
  return <Page current="/pricing">
    <main className="rates in">
      <header>
        <h1>Pricing</h1>
        <p>{CREDIT_MEANING} Every plan has a fixed number of credits a month, and you choose how to spend them.</p>
      </header>
      <section className="credit-key" aria-labelledby="costs">
        <h2 id="costs">What each ad costs</h2>
        <dl>{prices.map((p) => <div key={p.what}><dt>{p.what}</dt><dd>{p.credits} {p.credits === 1 ? "credit" : "credits"}</dd></div>)}</dl>
      </section>
      <div className="rate-grid">
        {plans.map((plan) => {
          const can = buys(plan.credits);
          return <section key={plan.id} className="rate">
            <div><h2>{plan.name}</h2><span>Coming soon</span></div>
            <p>{audiences[plan.id]}</p>
            <div className="amount"><strong>{rupees(plan.rupees)}</strong> a month</div>
            <p><b>{plan.credits} credits a month.</b> That makes:</p>
            <ul>
              <li>{can.images} image ads</li>
              <li>or {can.productVideos} product {can.productVideos === 1 ? "video" : "videos"} of 15 seconds</li>
              {plan.ugc === false ? <li className="without">No UGC videos</li> : <li>or {can.ugc} UGC videos of 30 seconds</li>}
            </ul>
          </section>;
        })}
      </div>
      <section className="credit-key" aria-labelledby="recharge">
        <h2 id="recharge">Used them all? Recharge</h2>
        <p>Add credits to carry on without changing plan. UGC videos need Growth or a bigger plan. Coming with the paid plans.</p>
        <dl>{recharges.map((r) => {
          const can = buys(r.credits);
          return <div key={r.id}><dt>{r.name}: {can.images} images{can.ugc ? `, or ${can.ugc} UGC ${can.ugc === 1 ? "video" : "videos"}` : `, or ${can.productVideos} product video of 15 seconds`}</dt><dd>{rupees(r.rupees)}</dd></div>;
        })}</dl>
      </section>
      <p className="rate-note">Generation uses credits even when you supply a photo. Edits to text, colours and cropping are free. Planned prices include GST and may change before launch. Questions? Email <a className="more" href={`mailto:${site.email}`}>{site.email}</a>. <a className="more" href="/studio">Open Studio</a></p>
      <Questions items={[
        { q: "What is a credit?", a: `${CREDIT_MEANING} Longer product videos use more, up to 18 credits for 30 seconds. Voice, music and captions are included.` },
        { q: "Can I mix images and videos?", a: "Yes. The numbers on each plan show what you could make if you spent every credit on one kind of ad. Split them any way you like." },
        { q: "Which plans include UGC videos?", a: "Growth, Pro and Agency. The Starter plan makes image ads and product videos." },
        { q: "Do edits use credits?", a: "Changing the wording, colours or crop is free. Filming one shot again costs only that shot’s credits, which you see first." },
        { q: "What if an ad fails?", a: "If the AI can’t make a shot, or it fails our product check, its credits come back to your account." },
        { q: "Does each size count as an ad?", a: "One design counts once, even when you download it in all three sizes." },
        { q: "Where can I check my credits?", a: "Open Plan in the Studio. The Studio also shows the cost before you make anything." },
      ]} />
    </main>
  </Page>;
}
