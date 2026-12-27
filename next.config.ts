import type { NextConfig } from "next";

// Pages of the website that used to be on this domain. Their links go to the home page.
const oldPages = ["book-demo", "crm", "ecommerce", "erp", "hrms"];

const config: NextConfig = {
  // Used by several routes. Bundling it into each one loads it more than once, which it warns against.
  serverExternalPackages: ["mediabunny"],
  redirects: async () => [
    // One address for the website. The studio, its API and files stay reachable on the bare domain, because ads
    // saved in a browser belong to the address they were made on.
    {
      source: "/:path((?!api/|studio|_next/|.*\\.).*)",
      has: [{ type: "host", value: "credstacks.com" }],
      destination: "https://www.credstacks.com/:path",
      permanent: true,
    },
    ...oldPages.map((page) => ({ source: `/${page}`, destination: "/", permanent: false })),
  ],
};

export default config;
