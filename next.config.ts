import type { NextConfig } from "next";

// Pages of the website that used to be on this domain. Their links go to the home page.
const oldPages = ["about", "book-demo", "contact", "crm", "ecommerce", "erp", "hrms", "terms"];

const config: NextConfig = {
  // Used by several routes. Bundling it into each one loads it more than once, which it warns against.
  serverExternalPackages: ["mediabunny", "ffmpeg-static"],
  outputFileTracingIncludes: {"/api/studio/video-export": ["./node_modules/ffmpeg-static/ffmpeg"], "/api/studio/video-assist": ["./node_modules/ffmpeg-static/ffmpeg"]},
  redirects: async () => [
    ...oldPages.map((page) => ({ source: `/${page}`, destination: "/", permanent: false })),
  ],
};

export default config;
