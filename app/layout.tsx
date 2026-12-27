import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/anek-devanagari/wght.css";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `${site.name}: ${site.title}`,
  description: site.description,
  metadataBase: new URL(site.url),
  alternates: { canonical: "./" },
  openGraph: { siteName: site.name, type: "website", locale: "en_IN", images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "One product photo made into Story, feed and square ads with Credstacks" }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
