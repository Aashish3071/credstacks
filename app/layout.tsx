import type { Metadata, Viewport } from "next";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/anek-devanagari/wght.css";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `${site.name}: ${site.title}`,
  description: site.description,
  // Remove this line when the name is final and the site should appear on Google.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
