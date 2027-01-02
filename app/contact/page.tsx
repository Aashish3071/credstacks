import type { Metadata } from "next";
import { Page as Ground } from "@/components/Chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Contact | ${site.name}`,
  description: "Email Credstacks about your account, an ad you are making, your data or working together.",
};

export default function Page() {
  return (
    <Ground>
      <header className="intro in">
        <h1>Contact</h1>
        <p>Email us at <a className="more" href={`mailto:${site.email}`}>{site.email}</a>.</p>
      </header>
      <main className="in prose">
        <h2>Help with an ad or your account</h2>
        <p>Write from the address you signed up with. Tell us what you were making, what went wrong and which phone or browser you used. A screenshot helps. Never send us your password.</p>
        <h2>Your data</h2>
        <p>You can delete your account yourself: open Account in the studio and choose Delete my account. The <a className="more" href="/privacy">privacy page</a> explains what we keep.</p>
        <h2>Press and partnerships</h2>
        <p>Use the same address and put the subject in the first line.</p>
      </main>
    </Ground>
  );
}
