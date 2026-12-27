# Credstacks

Turns one brand setup into image and video ads, without prompts. The public site is at `/` and the studio, where people make and manage ads, is at `/studio`.

## Run it

```bash
npm install
npm run dev
```

## Where things are

- `lib/site.ts`: product name and page title. Prices and credits are in `lib/studio/credits.ts` (see `docs/pricing.md`).
- `lib/samples.ts`: made-up businesses and ad copy used by the demo.
- `components/Landing.tsx`, `Pricing.tsx`, `HowItWorks.tsx`: the main pages.
- `components/HeroPhone.tsx`: the homepage's 3D phone and prints. The ads on it are drawn by the studio's own `draw.ts`. Browsers without 3D get a flat ad.
- `components/AccountPage.tsx`, `AccountForm.tsx`: `/signup` and `/login`. `ResetForms.tsx`: `/forgot` and `/reset`. They use the studio's accounts.
- `components/Chrome.tsx`: menu, footer and the sections pages share. `Page` sets a page's colour, and the homepage changes it to match the sample business on show.
- `app/globals.css`: the look of the website, and the colours, type and buttons the studio builds on. `app/studio/studio.css`: the rest of the studio.

## What we are building

`docs/PRD.md` and `docs/BRD.md` are the product and business requirements. Two later decisions replace parts of them: ads are made only with Credstacks' own AI keys, and AI presenters are allowed when they never pose as a real customer. No AI label is drawn on ads (decided 27 December 2026). Downloads remind people to check each platform's own disclosure settings.

## The studio

- `lib/studio/recipes.ts`: goals, headlines, settings, and the instructions written for the AI. People never see a prompt.
- `lib/studio/doc.ts` and `draw.ts`: the design of an ad and the one function that draws it. The editor, library and downloads all use it.
- `lib/studio/media.ts`: photo sizing and PNG/MP4/WebM export. Runs in the browser.
- `lib/studio/providers.ts`: every AI call, all through Vercel AI Gateway. `lib/studio/routing.ts` names the models.
- `lib/studio/store.ts`: where work is kept: the person's account when signed in, otherwise their browser.

Every server-generated AI ad is made with Credstacks' own AI keys, set in Vercel (`AI_GATEWAY_API_KEY`, or the project's own sign-in on Vercel). People never bring their own API keys, and no key belongs in this repo. The local free test workflow imports media files instead. The studio asks search engines not to list it.

## The engine

Makes a full pack (three image ads and an optional clip) from one photo, a name and a goal. It needs accounts to be on.

- `lib/studio/planner.ts`: reads the photo, plans the ideas and headlines, and checks each finished picture against the photo. Headlines with a price, number, discount or claim the person didn't give are dropped.
- `lib/studio/engine.ts`: the jobs and the credits. Jobs are rows in `studio_jobs`. The request that starts a pack keeps working after it answers, then hands over to a fresh one before Vercel's 300-second limit.
- `lib/studio/frames.ts`: the frames a clip starts and ends on. It starts on the person's photo, filling a Story. It ends on the end card without its words (the photo in a rounded square on the brand colour). The words are drawn by the studio over the clip and on the end card (`drawEnding` in `lib/studio/media.ts`), so they stay sharp and can be changed.
- `lib/studio/story.ts`: plans three ideas for a product video (15 to 30 seconds, no presenter) or a UGC video (30 seconds, one presenter), and checks every answer.
- `lib/studio/ugc.ts`: how UGC is made to look filmed on a phone, taken from the owner's playbook. It holds the picture and video prompts, the four shots (hook, product in hand, demonstration, close), and what a clip has to pass. A presenter is an invented person and never speaks as a customer ("I bought", reviews and results are dropped).
- UGC is made in this order: voice lines, one presenter, a reference sheet of that person, one checked picture of them holding the product, then the four shots. Talking shots use HeyGen and keep the voice filmed with them. The demonstration and product videos use MiniMax H3 Max. The studio mixes voice and music in the browser (`mixSound` in `lib/studio/media.ts`). `STUDIO_VOICE_FEMALE` and `STUDIO_VOICE_MALE` can hold other ElevenLabs voice IDs, such as Indian voices.
- `app/api/studio/packs/route.ts`: starts packs, tries a failed ad again, and gives the studio news. `app/api/studio/engine/route.ts` is the handover.

Every picture and video is paid for with credits: 1 credit is 1 image, a product video is 9 for 15 seconds and 18 for 30, and a 30-second UGC video is 15. Storyboards are free, but an account needs the credits to film one and gets ten rounds in 30 days plus one for every three credits spent. `STUDIO_FREE_CREDITS` is what each account starts with (0 when unset), `STUDIO_DAILY_CREDIT_LIMIT` caps a day, and accounts listed in `STUDIO_TEAM_EMAILS` (comma separated) have no limit. Every change is a row of kind `credit` in `studio_usage`, so adding credits is adding a row. A shot that fails gives its credits back. Payments aren't connected yet.


## Studio accounts

Sign-in is by email and password. It runs inside the app (Better Auth) on the same Neon database as the sign-ups. Photos and clips go to Vercel Blob. Accounts switch on when `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BLOB_READ_WRITE_TOKEN` are all set (see `.env.example`). The Blob store has to be private.

- `lib/studio/server.ts`: sign-in settings and the check every studio route starts with.
- `lib/studio/account.ts`: sign-in from the browser's side.

- `lib/studio/mail.ts`: the emails for confirming an address and resetting a password, sent through Resend. They switch on when `RESEND_API_KEY` and `MAIL_FROM` are both set. From then on, free credits start only after a person confirms their email, and that includes accounts made earlier.
- `/forgot` and `/reset`: password reset. It logs the person out on every device.
- Deleting an account, in the studio under Account, removes the person's files and then every row they own.

## Early access list

People who joined the waiting list before sign-up opened are in the `early_access` table of the Neon database.

Read the addresses in Vercel under Storage, or in the Neon console.

To change the database, add a numbered file to `db/migrations`. Each file runs once, on the next production build.

## AI models

All models run through Vercel AI Gateway with one balance, and video needs at least $10 in it. The list is in `lib/studio/routing.ts` and what each costs is in `lib/studio/credits.ts`. Change both together. Veo isn't used, by the owner's decision. A failed call is never sent to another service.

- Offline tests: `npm test`. They replace the network, so they cost nothing. GitHub runs them and the type check on every pull request.
- Production builds run `node scripts/provider-preflight.mjs` first. It warns when the gateway can't be reached or its balance is under $10, and never blocks a build. Add `--check` to run it by hand.
- `STUDIO_AI_OFF=1` switches every AI ad off.

### Free ad testing
Studio → **Free testing** is a local-only assembly and export workspace for static, video and UGC ads. It never submits an AI request and doesn't use credits. Signed-in accounts have separate browser-local draft keys; drafts are not cloud-synced. Clear the draft before sharing a browser profile.

For a UGC test, upload the genuine product image, enter only verified product facts, choose a local test direction, and copy each shot prompt into fal Agent separately. Check the allowance there before generating; fal Agent usage is independent of the API and Credstacks cannot verify or spend its daily allowance. Import three clips (9 seconds or longer, with decodable audio for presenter shots), preview their voice and product packaging, then export a 30-second ad using the existing design renderer. The three-second end card uses the original product image. The exporter preserves native audio and uses MP4/H.264/AAC or WebM/VP9/Opus when AAC is unavailable. This mode tests assembly, not the paid API integration or automatic label repair/lip-sync quality.

Production chat now distinguishes UGC ads (three creator-led concepts) and product video ads; static and motion designs remain available in the ad editor.
