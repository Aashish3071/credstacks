import { packs } from "@/lib/site";
import { Page, Questions } from "./Chrome";

const plans = [
  { name: "Free", price: "₹0", per: "no card needed", audience: "For making ads with your own photos.", features: ["Unlimited photo ads", "Videos with a slow zoom", "Custom headlines and brand colours"] },
  { ...packs[0], audience: "For a launch or a seasonal offer.", features: ["20 image ads", "2 short videos from photos", "One payment, no renewal"] },
  { ...packs[1], audience: "For regular campaigns and new stock.", features: ["40 image ads per month", "8 short videos per month", "AI footage in 2 of the 8 videos"] },
];

export function Pricing() {
  return <Page current="/pricing">
    <main className="rates in">
      <header><h1>Pricing</h1><p>Start free with your photos. AI packs are coming soon.</p></header>
      <div className="rate-grid">
        {plans.map((plan, i) => <section key={plan.name} className="rate">
          <div><h2>{plan.name}</h2><span>{i ? "Coming soon" : "Available now"}</span></div>
          <p>{plan.audience}</p>
          <div className="amount"><strong>{plan.price}</strong> {plan.per}</div>
          <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
          {!i && <a href="/studio" className="btn main">Create an ad</a>}
        </section>)}
      </div>
      <p className="rate-note">All plans include Story, feed and square exports. Planned prices include GST and may change before launch.</p>
      <Questions items={[
        { q:"What can I test without using AI credits?", a:"Use Free testing in Studio to create static ads or assemble your own video and UGC clips locally. If you make clips with another tool, that tool’s own charges apply." },
        { q:"Do the planned packs include UGC ads?", a:"The planned packs cover image ads and short videos. UGC ads use AI clip credits: three for a standard ad and four for a hands-on demo. Studio shows the total before you render." },
        { q:"Does each size count as an ad?", a:"One design counts once, even when you download it in all three sizes." },
        { q:"Do edits use my allowance?", a:"Changing the wording, colours or crop is free. Generating a new AI scene or clip uses your account allowance." },
        { q:"Where can I check my AI balance?", a:"Open Plan in the Studio to see the images and clips left in your account." },
      ]} />
    </main>
  </Page>;
}
