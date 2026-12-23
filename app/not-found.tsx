import { Footer, JoinBand, Nav } from "@/components/Chrome";

export default function NotFound() {
  return (
    <>
      <header className="band page-top">
        <Nav />
        <h1>This page isn&apos;t here</h1>
        <p>Credstacks has a new website, so some older pages are gone. <a className="more" href="/">Go to the home page</a></p>
      </header>
      <main>
        <JoinBand />
      </main>
      <Footer />
    </>
  );
}
