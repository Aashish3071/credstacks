# Credstacks

Turns one brand setup into image and video ads, without prompts. Only the landing page exists so far.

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

## Turning on sign-ups

1. Create a Supabase project and run `supabase/migrations/0001_early_access.sql`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`), then build again.

Until both are set, the form tells visitors that sign-ups aren't open yet.

The website can only add addresses. Read them in the Supabase dashboard, in the `early_access` table.
