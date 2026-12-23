import { Page } from "@/components/Chrome";

export default function NotFound() {
  return (
    <Page>
      <main className="intro in">
        <h1>This page isn&apos;t here</h1>
        <p>Credstacks has a new website, so some older pages are gone.</p>
        <a className="btn main" href="/">Go to the home page</a>
      </main>
    </Page>
  );
}
