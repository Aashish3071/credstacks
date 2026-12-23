import type { Metadata } from "next";
import { Footer, Nav, Page as Ground } from "@/components/Chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy | ${site.name}`,
  description: "What Credstacks keeps when you create an account and make ads, and why.",
};

export default function Page() {
  return (
    <Ground color="#14233d">
      <Nav />
      <header className="intro band">
        <h1>Privacy</h1>
        <p>This covers the Credstacks website, your account and the studio.</p>
      </header>
      <main className="band prose">
        <h2>Your account</h2>
        <p>We save your email address and a scrambled form of your password that we can&apos;t read back. While you are logged in, we also keep a record of the session, which includes your IP address and browser type, to keep your account safe.</p>
        <h2>Your work</h2>
        <p>We save the brand details, logo, photos and ads you add or make, so you can open them on any device. Deleting an ad in the studio removes it from your library.</p>
        <h2>AI pictures and clips</h2>
        <p>When you ask for one, your photo and what you typed about it go to the AI service that makes it. Ads made from your own photos without AI are not sent to an AI service.</p>
        <p>If you add your own key for an AI service, it stays in a protected cookie in your browser for 30 days. We don&apos;t save it in our database.</p>
        <h2>Early access list</h2>
        <p>If you joined the early access list, we saved your email address and the time you joined. We use it only to email you about Credstacks.</p>
        <h2>Who handles it</h2>
        <p>The website, database and files run on hosting services that store and process data for us. We don&apos;t sell your data.</p>
        <h2>How to be removed</h2>
        <p>Email <a className="more" href={`mailto:${site.email}`}>{site.email}</a> from the address you signed up with, and we&apos;ll delete your account and everything in it.</p>
      </main>
      <Footer />
    </Ground>
  );
}
