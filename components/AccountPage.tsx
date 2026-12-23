import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { businesses, type BusinessId } from "@/lib/samples";
import { accountsOn, backend } from "@/lib/studio/server";
import { AccountForm } from "./AccountForm";
import { Ad } from "./Ad";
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
  const show = (["salon", "auto", "clinic"] as BusinessId[]).map((id) => businesses.find((b) => b.id === id)!);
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
        <div className="beside" aria-hidden="true">
          {show.map((b, i) => <Ad key={b.id} business={b} goal={i} size={i ? "4:5" : "9:16"} />)}
        </div>
      </main>
    </Page>
  );
}
