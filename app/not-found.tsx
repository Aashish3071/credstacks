import { Page } from "@/components/Chrome";
import { site } from "@/lib/site";

export default function NotFound() {
  return (
    <Page>
      <main className="intro in">
        <h1>This page isn&apos;t here</h1>
        <p>Credstacks has a new website, so some older pages are gone. If you need help, email <a className="more" href={`mailto:${site.email}`}>{site.email}</a>.</p>
        <a className="btn main" href="/">Go to the home page</a>
      </main>
    </Page>
  );
}
