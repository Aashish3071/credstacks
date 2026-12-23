import { Footer, Nav, Page } from "@/components/Chrome";

export default function NotFound() {
  return (
    <Page color="#231a15">
      <Nav />
      <main className="intro band lost">
        <h1>This page isn&apos;t here</h1>
        <p>Credstacks has a new website, so some older pages are gone.</p>
        <a className="btn main big" href="/">Go to the home page</a>
      </main>
      <Footer />
    </Page>
  );
}
