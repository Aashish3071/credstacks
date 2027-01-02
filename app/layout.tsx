import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/anek-devanagari/wght.css";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "./globals.css";
import Script from "next/script";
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

// Google Tag Manager. The "gtm.start" line makes the container's "All Pages" triggers fire.
// Left off /reset, because that address holds the password reset token.
const gtm = `if (location.pathname !== "/reset") {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=GTM-TLFXLHW8";
  document.head.appendChild(s);
}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        <Script id="gtm">{gtm}</Script>
      </body>
    </html>
  );
}
