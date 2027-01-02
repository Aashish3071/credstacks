import type { ReactNode } from "react";
import { site } from "@/lib/site";
import { MobileMenu, NavAccount } from "./NavAccount";

// The stacked mark from the Credstacks logo.
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="12.5" y="1" width="27" height="11" rx="3.5" opacity=".4" />
      <rect x="6.5" y="14.5" width="27" height="11" rx="3.5" opacity=".7" />
      <rect x=".5" y="28" width="27" height="11" rx="3.5" />
    </svg>
  );
}

const links = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/#examples", label: "Examples" },
  { href: "/guides", label: "Guides" },
  { href: "/pricing", label: "Pricing" },
];

// Every public page: the menu, the page itself and the footer, on the same ground.
export function Page({ current, children }: { current?: string; children: ReactNode }) {
  const list = links.map((l) => (
    <a key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{l.label}</a>
  ));
  return (
    <>
      <header className="top in">
        <a className="brand" href="/"><Mark />{site.name}</a>
        <nav className="links" aria-label="Main">{list}</nav>
        <NavAccount />
        <MobileMenu>{list}</MobileMenu>
      </header>
      {children}
      <footer>
        <div className="in">
          <a className="brand" href="/"><Mark />{site.name}</a>
          <div>
            {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            <a href="/for">Ads by industry</a>
            <a href="/hindi-ads">Hindi ads</a>
            <a href="/about">About</a>
            <a href="/contact">Contact</a>
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </div>
        </div>
      </footer>
    </>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="faq in" aria-labelledby="faq">
      <h2 id="faq">Common questions</h2>
      <div>
        {items.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
