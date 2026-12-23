# Credstacks

Turns one brand setup into image and video ads, without prompts. The public site is at `/` and the studio, where people make and manage ads, is at `/studio`.

## Run it

```bash
npm install
npm run dev
```

## Where things are

- `lib/site.ts`: product name, page title and prices.
- `lib/samples.ts`: made-up businesses and ad copy used by the demo.
- `components/Landing.tsx`, `Pricing.tsx`, `HowItWorks.tsx`: the three pages.
- `components/Chrome.tsx`: menu, footer and the sections pages share.
- `app/api/early-access/route.ts`: saves sign-ups, through `lib/db.ts`.

## The studio

- `lib/studio/recipes.ts`: goals, headlines, settings, and the instructions written for the AI. People never see a prompt.
- `lib/studio/doc.ts` and `draw.ts`: the design of an ad and the one function that draws it. The editor, library and downloads all use it.
- `lib/studio/media.ts`: photo sizing and PNG/MP4 export. Runs in the browser.
- `lib/studio/providers.ts`: FreeModel and fal.ai. Add or swap an AI service here.
- `lib/studio/store.ts`: where work is kept: the person's account when signed in, otherwise their browser.

People connect their own AI key at `/studio#keys`. It is kept in an HTTP-only cookie, so no key belongs in this repo or in environment variables. Before launch this has to become credits and our own server-side keys. The studio is not linked from the public site and asks search engines not to list it.

## Studio accounts

Sign-in is by email and password. It runs inside the app (Better Auth) on the same Neon database as the sign-ups. Photos and clips go to Vercel Blob. Accounts switch on when `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BLOB_READ_WRITE_TOKEN` are all set (see `.env.example`). The Blob store has to be private.

- `lib/studio/server.ts`: sign-in settings and the check every studio route starts with.
- `lib/studio/account.ts`: sign-in from the browser's side.

Before customers join, add an email sender so people can confirm their address and reset a forgotten password. Neither exists yet.

## Sign-ups

Addresses are saved in the `early_access` table of a Neon database. Connecting the database to the project in Vercel sets `DATABASE_URL`, and the next production build creates the table. Until then, the form tells visitors that sign-ups aren't open yet.

Read the addresses in Vercel under Storage, or in the Neon console.

To change the database, add a numbered file to `db/migrations`. Each file runs once, on the next production build.
