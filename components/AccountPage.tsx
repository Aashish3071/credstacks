import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { accountsOn, backend } from "@/lib/studio/server";
import { AccountForm } from "./AccountForm";
import { Nav, Page } from "./Chrome";

async function signedIn() {
  try {
    return !!(await backend().auth.api.getSession({ headers: await headers() }));
  } catch (err) {
    console.error("session check failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

export async function AccountPage({ isNew = false }: { isNew?: boolean }) {
  const open = accountsOn();
  if (open && (await signedIn())) redirect("/studio");
  return (
    <Page color={isNew ? "#7a2f1a" : "#14233d"}>
      <Nav />
      <main className="enter band">
        {open ? <AccountForm isNew={isNew} /> : (
          <div className="account">
            <h1>{isNew ? "Create your account" : "Log in"}</h1>
            <p>Accounts aren’t switched on for this copy of the site. You can still try the studio, and your work stays in this browser.</p>
            <a className="btn main big" href="/studio">Open the studio</a>
          </div>
        )}
        <figure className="beside"><img src={isNew ? "/samples/salon.jpg" : "/samples/suv.jpg"} alt="" /><figcaption>{isNew ? "Beauty" : "Automotive"} · Sample campaign</figcaption></figure>
      </main>
    </Page>
  );
}
