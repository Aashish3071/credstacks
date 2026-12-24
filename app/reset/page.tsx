import type { Metadata } from "next";
import { Page as Ground } from "@/components/Chrome";
import { ResetForm } from "@/components/ResetForms";
import { site } from "@/lib/site";

// The address holds the reset token, so it isn't passed on to other sites.
export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer", title: `Set a new password | ${site.name}` };

// The link in the email comes here, with a token when it is still good.
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return (
    <Ground>
      <main className="enter in">
        {typeof token === "string" && token ? <ResetForm token={token} /> : (
          <div className="account">
            <h1>This link doesn’t work any more</h1>
            <p>It has expired or was already used. Ask for a new one and open it within an hour.</p>
            <a className="btn main big" href="/forgot">Send a new link</a>
          </div>
        )}
      </main>
    </Ground>
  );
}
