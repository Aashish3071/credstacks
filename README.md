# Credstacks

Turns one brand setup into image and video ads, without prompts. Only the landing page exists so far.

## Run it

```bash
npm install
npm run dev
```

## Where things are

- `lib/site.ts`: product name, page title and prices.
- `lib/samples.ts`: made-up businesses and ad copy used by the demos.
- `components/AdEditor.tsx`: the click-to-edit ad.
- `components/Landing.tsx`: page sections and wording.
- `app/api/early-access/route.ts`: saves sign-ups.

## Turning on sign-ups

1. Create a Supabase project and run `supabase/migrations/0001_early_access.sql`.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the server (see `.env.example`).

Until both are set, the form tells visitors that sign-ups aren't open yet.

The page asks search engines not to list it. Remove `robots` in `app/layout.tsx` at launch.
