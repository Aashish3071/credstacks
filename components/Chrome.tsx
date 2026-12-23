import { site } from "@/lib/site";
import { EarlyAccessForm } from "./EarlyAccessForm";

// The stacked mark from the Credstacks logo, in the page's blue.
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="12.5" y="1" width="27" height="11" rx="3.5" opacity=".35" />
      <rect x="6.5" y="14.5" width="27" height="11" rx="3.5" opacity=".65" />
      <rect x=".5" y="28" width="27" height="11" rx="3.5" />
    </svg>
  );
}

const links = [
  { href: "/#try", label: "Try it" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

export function Nav({ current, joinHref = "#join" }: { current?: string; joinHref?: string }) {
  return (
    <nav aria-label="Main">
      <a className="brand" href="/"><Mark />{site.name}</a>
      {links.map((l) => (
        <a key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{l.label}</a>
      ))}
      <a className="cta" href={joinHref}>Get early access</a>
    </nav>
  );
}

export function JoinBand() {
  return (
    <section className="join-band band" id="join">
      <h2>Get early access to Credstacks</h2>
      <EarlyAccessForm id="email-end" />
    </section>
  );
}

export function Footer() {
  return (
    <footer className="band">
      <b><Mark />{site.name}</b>
      <p>The businesses shown are made up, and their photos are AI-generated.</p>
      <p><a href={`mailto:${site.email}`}>{site.email}</a> <a href="/privacy">Privacy</a></p>
    </footer>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="faq band">
      <h2>Common questions</h2>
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
