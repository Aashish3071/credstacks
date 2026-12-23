import type { NextConfig } from "next";

// Pages of the website that used to be on this domain. Their links go to the home page.
const oldPages = ["about", "book-demo", "contact", "crm", "ecommerce", "erp", "hrms", "terms"];

const config: NextConfig = {
  redirects: async () => [
    ...oldPages.map((page) => ({ source: `/${page}`, destination: "/", permanent: false })),
    // How it works is now a section of the home page.
    { source: "/how-it-works", destination: "/#how", permanent: false },
  ],
};

export default config;
