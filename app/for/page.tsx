import type { Metadata } from "next";
import { Page } from "@/components/Chrome";
import { site } from "@/lib/site";
import { uses } from "@/lib/uses";

export const metadata: Metadata = {
  title: `Ads for every kind of business | ${site.name}`,
  description: "See how shops, car dealers, salons and cafés can turn their own photos into advertising creative.",
  alternates: { canonical: "/for" },
};

export default function ForIndex() {
  return (
    <Page current="/for">
      <main>
        <header className="intro in business-intro">
          <h1>Ads for every kind of business</h1>
          <p>If you can take a photo of what you sell, you can make ads for it. Here is what that looks like for four kinds of business.</p>
        </header>
        <section className="band" aria-label="Kinds of business">
          <div className="in">
            <ul className="uses">
              {uses.map((u) => (
                <li key={u.slug}>
                  <a href={`/for/${u.slug}`}>
                    <img src={`/home/${u.sample}/story.jpg`} alt="" width={810} height={1440} loading="lazy" />
                    <h2>{u.title}</h2>
                    <p>{u.intro.split(". ")[0]}.</p>
                    <span className="more">See ads for {u.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="in prose wide">
          <h2>Not on the list?</h2>
          <p>Clinics, gyms, coaching classes, hotels, florists, furniture stores and local services all work the same way. Start with a clear photo of your product, your place or your team, choose what you want to promote, and change anything before you post.</p>
          <p>Selling to customers who read Hindi? See how to make <a className="more" href="/hindi-ads">ads in Hindi and Hinglish</a>.</p>
          <p><a className="btn main" href="/signup">Make your first ad</a></p>
        </section>
      </main>
    </Page>
  );
}
