import { Page } from "@/components/Chrome";
import { GuideLinks } from "@/components/GuideLinks";

export const metadata = {
  title: "Social Media Ad Creative Guides | Credstacks",
  description: "Learn how to photograph products, adjust Instagram ad formats and turn a still photo into a short video with practical small business examples.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  return <Page current="/guides">
    <main>
      <header className="in intro">
        <span className="eyeline">Credstacks guides</span>
        <h1>Making social media ads</h1>
        <p>Start with the part you’re working on. Each guide follows one example from a small business, with checks you can use before you publish.</p>
      </header>
      <GuideLinks current="index" />
    </main>
  </Page>;
}
