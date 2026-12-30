import type { Metadata } from "next";
import { Page as Ground } from "@/components/Chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy | ${site.name}`,
  description: "What Credstacks keeps when you create an account and make ads, and why.",
};

export default function Page() {
  return (
    <Ground>
      <header className="intro in">
        <h1>Privacy</h1>
        <p>This covers the Credstacks website, your account and the studio.</p>
      </header>
      <main className="in prose">
        <h2>Your account</h2>
        <p>We save your email address and a scrambled form of your password that we can&apos;t read back. While you are logged in, we also keep a record of the session, which includes your IP address and browser type, to keep your account safe. An email service sends you the messages your account needs, such as a link to reset your password.</p>
        <h2>Your work</h2>
        <p>We save the brand details, logo, photos and ads you add or make, so you can open them on any device. Deleting an ad in the studio removes it from your library.</p>
        <h2>AI pictures and clips</h2>
        <p>For AI features, we send your product photo and brief to the services that plan and generate your ad. They run through Vercel AI Gateway, which passes each request to the maker of the AI model we use. We may compare generated images with the original to check product details. Ads made from your own photos without AI are not sent to an AI service.</p>
        <h2>Measurement</h2>
        <p>We use Google Tag Manager to load tools that measure how the website and studio are used. Google and those tools may receive the pages you visit, your IP address and browser details, and may set cookies.</p>
        <h2>Early access list</h2>
        <p>If you joined the early access list, we saved your email address and the time you joined. We use it only to email you about Credstacks.</p>
        <h2>Who handles it</h2>
        <p>The website, database and files run on hosting services that store and process data for us. We don&apos;t sell your data.</p>
        <h2>How to be removed</h2>
        <p>Open Account in the studio and choose Delete my account. Your account, brand, photos and ads are deleted straight away. You can also email <a className="more" href={`mailto:${site.email}`}>{site.email}</a> from the address you signed up with, and we&apos;ll do it for you. Email us to come off the early access list too.</p>
      </main>
    </Ground>
  );
}
