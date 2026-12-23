import type { CSSProperties, ReactNode } from "react";
import { site } from "@/lib/site";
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
  { href: "/#try", label: "Live demo" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

// The page's ground. It takes the colour it is given, darkened so ivory text stays readable.
export function Page({ color, children }: { color: string; children: ReactNode }) {
  return <div className="page" style={{ "--amb": color } as CSSProperties}>{children}</div>;
}

export function Nav({ current }: { current?: string }) {
  const list = links.map((l) => (
    <a key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{l.label}</a>
  ));
  return (
    <nav className="top band" aria-label="Main">
      <a className="brand" href="/"><Mark />{site.name}</a>
      <div className="links">{list}</div>
      <NavAccount />
      <details className="menu">
        <summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
        <div>{list}</div>
      </details>
    </nav>
  );
}

export function StartBand() {
  return (
    <section className="start band">
      <h2>Make an ad with your photo</h2>
      <p>Start with an image or a six-second motion ad.</p>
      <a className="btn main big" href="/studio#new">Open Studio ↗</a>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="band">
      <p>The businesses shown are made up, and their photos are AI-generated.</p>
      <div>
        {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        <a href="/privacy">Privacy</a>
        <a href={`mailto:${site.email}`}>{site.email}</a>
      </div>
    </footer>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="faq band">
      <h2>Before you start</h2>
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
