import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy | ${site.name}`,
  description: "What we do with the email address you give us for early access.",
};

export default function Page() {
  return (
    <>
      <header className="band page-top">
        <Nav joinHref="/#join" />
        <h1>Privacy</h1>
        <p>This covers the Credstacks website and early access list.</p>
      </header>
      <main className="band prose">
        <h2>What we collect</h2>
        <p>If you join the early access list, we save your email address and the time you joined. We don&apos;t ask for anything else.</p>
        <h2>What we use it for</h2>
        <p>We use it to email you about early access to Credstacks. We don&apos;t sell it or use it for anything else.</p>
        <h2>Who handles it</h2>
        <p>The website and its database run on hosting services that store and process data for us.</p>
        <h2>How to be removed</h2>
        <p>Email <a className="more" href={`mailto:${site.email}`}>{site.email}</a> and we&apos;ll delete your address from the list.</p>
      </main>
      <Footer />
    </>
  );
}
