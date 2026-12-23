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
- `app/api/early-access/route.ts`: saves sign-ups.

## The studio

- `lib/studio/recipes.ts`: goals, headlines, settings, and the instructions written for the AI. People never see a prompt.
- `lib/studio/doc.ts` and `draw.ts`: the design of an ad and the one function that draws it. The editor, library and downloads all use it.
- `lib/studio/media.ts`: photo sizing and PNG/MP4 export. Runs in the browser.
- `lib/studio/providers.ts`: FreeModel and fal.ai. Add or swap an AI service here.
- `lib/studio/store.ts`: where work is kept: the person's Supabase account when signed in, otherwise their browser.
- `lib/studio/account.ts`: sign-in by email link.

People connect their own AI key at `/studio#keys`. It is kept in an HTTP-only cookie, so no key belongs in this repo or in environment variables. Before launch this has to become credits and our own server-side keys. The studio is not linked from the public site and asks search engines not to list it.

## Turning on studio accounts

1. Run `supabase/migrations/0002_studio.sql` in the same Supabase project.
2. In Supabase, under Authentication, URL Configuration, set the site URL and allow `https://www.credstacks.com/studio` and `http://localhost:3100/studio`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.
4. Before customers join, connect your own email sender under Authentication, Emails. Supabase's built-in one is for testing and sends only a few emails an hour.

## Turning on sign-ups

1. Create a Supabase project and run `supabase/migrations/0001_early_access.sql`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`), then build again.

Until both are set, the form tells visitors that sign-ups aren't open yet.

The website can only add addresses. Read them in the Supabase dashboard, in the `early_access` table.
