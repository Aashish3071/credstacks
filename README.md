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
- `app/api/early-access/route.ts`: saves sign-ups, through `lib/db.ts`.

## Sign-ups

Addresses are saved in the `early_access` table of a Neon database. Connecting the database to the project in Vercel sets `DATABASE_URL`, and the next production build creates the table. Until then, the form tells visitors that sign-ups aren't open yet.

Read the addresses in Vercel under Storage, or in the Neon console.

To change the database, add a numbered file to `db/migrations`. Each file runs once, on the next production build.
