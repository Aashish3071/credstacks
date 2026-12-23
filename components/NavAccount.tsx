"use client";

import { useEffect, useState } from "react";

// Only a hint for the menu, so public pages don't ask the server who is visiting. The studio does the real check.
const HINT = "credstacks-signed-in";
export function rememberSignedIn(yes: boolean) {
  try {
    if (yes) localStorage.setItem(HINT, "1");
    else localStorage.removeItem(HINT);
  } catch {
    // Storage is blocked, so the menu keeps showing Log in.
  }
}

export function NavAccount() {
  const [known, setKnown] = useState(false);
  useEffect(() => {
    try {
      setKnown(!!localStorage.getItem(HINT));
    } catch {}
  }, []);
  if (known) return <a className="btn main" href="/studio">Open studio</a>;
  return (
    <>
      <a href="/login">Log in</a>
      <a className="btn main" href="/signup">Get started</a>
    </>
  );
}

export function MobileMenu({ children }: { children: React.ReactNode }) {
  return (
    <details className="menu" onClick={event => {
      if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.open = false;
    }}>
      <summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
      <nav aria-label="Main">{children}</nav>
    </details>
  );
}
