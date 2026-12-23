import type { ReactNode } from "react";
import { site } from "@/lib/site";
import { uses } from "@/lib/uses";
import { NavAccount } from "./NavAccount";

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
  { href: "/for", label: "Businesses" },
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
        <details className="menu">
          <summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <nav aria-label="Main">{list}</nav>
        </details>
      </header>
      {children}
      <footer>
        <div className="in">
          <div className="cols">
            <div>
              <a className="brand" href="/"><Mark />{site.name}</a>
              <p>Ads and short videos from your own photos, for any business.</p>
            </div>
            <nav aria-label="Product">
              <h2>Product</h2>
              {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
              <a href="/signup">Sign up</a>
            </nav>
            <nav aria-label="Businesses">
              <h2>Businesses</h2>
              {uses.map((u) => <a key={u.slug} href={`/for/${u.slug}`}>{u.name[0].toUpperCase() + u.name.slice(1)}</a>)}
            </nav>
            <nav aria-label="Company">
              <h2>Company</h2>
              <a href="/privacy">Privacy</a>
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </nav>
          </div>
          <p className="note">The businesses shown are samples. Their photos are AI-made, and their ads were designed to show the finished look.</p>
        </div>
      </footer>
    </>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="faq in" aria-labelledby="faq">
      <h2 id="faq">Questions</h2>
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
