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
- `components/Landing.tsx`, `Pricing.tsx`, `HowItWorks.tsx`: the main pages.
- `components/HeroPhone.tsx`: the homepage's 3D phone and prints. The ads on it are drawn by the studio's own `draw.ts`. Browsers without 3D get a flat ad.
- `components/AccountPage.tsx`, `AccountForm.tsx`: `/signup` and `/login`. They use the studio's accounts.
- `components/Chrome.tsx`: menu, footer and the sections pages share. `Page` sets a page's colour, and the homepage changes it to match the sample business on show.
- `app/globals.css`: the look of the website, and the colours, type and buttons the studio builds on. `app/studio/studio.css`: the rest of the studio.
- `app/api/early-access/route.ts`: saved the old waiting list, through `lib/db.ts`. No page uses it now.

## The studio

- `lib/studio/recipes.ts`: goals, headlines, settings, and the instructions written for the AI. People never see a prompt.
- `lib/studio/doc.ts` and `draw.ts`: the design of an ad and the one function that draws it. The editor, library and downloads all use it.
- `lib/studio/media.ts`: photo sizing and PNG/MP4 export. Runs in the browser.
- `lib/studio/providers.ts`: FreeModel and fal.ai. Add or swap an AI service here.
- `lib/studio/store.ts`: where work is kept: the person's account when signed in, otherwise their browser.

People connect their own AI key at `/studio#plan`. It is kept in an HTTP-only cookie, so no key belongs in this repo. The studio asks search engines not to list it.

## The engine

Makes a full pack (three image ads and an optional clip) from one photo, a name and a goal. It needs accounts to be on.

- `lib/studio/planner.ts`: reads the photo, plans the ideas and headlines, and checks each finished picture against the photo. Headlines with a price, number, discount or claim the person didn't give are dropped.
- `lib/studio/engine.ts`: the jobs and the allowance. Jobs are rows in `studio_jobs`. The request that starts a pack keeps working after it answers, then hands over to a fresh one before Vercel's 300-second limit.
- `app/api/studio/packs/route.ts`: starts packs, tries a failed ad again, and gives the studio news. `app/api/studio/engine/route.ts` is the handover.

Packs use the account's allowance when `FREEMODEL_API_KEY` or `FAL_KEY` is set on the server, and otherwise the person's own key. `STUDIO_FREE_IMAGES` and `STUDIO_FREE_CLIPS` set how much each account gets. Extra allowance is a row in `studio_usage`. Failed ads are given back.

People's own keys are never saved in the database. Packs on their own key pause if they need longer than one request, and carry on when the studio is open again.

## Studio accounts

Sign-in is by email and password. It runs inside the app (Better Auth) on the same Neon database as the sign-ups. Photos and clips go to Vercel Blob. Accounts switch on when `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BLOB_READ_WRITE_TOKEN` are all set (see `.env.example`). The Blob store has to be private.

- `lib/studio/server.ts`: sign-in settings and the check every studio route starts with.
- `lib/studio/account.ts`: sign-in from the browser's side.

Before customers join, add an email sender so people can confirm their address and reset a forgotten password. Neither exists yet.

## Early access list

People who joined the waiting list before sign-up opened are in the `early_access` table of the Neon database.

Read the addresses in Vercel under Storage, or in the Neon console.

To change the database, add a numbered file to `db/migrations`. Each file runs once, on the next production build.
