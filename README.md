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
- `components/AccountPage.tsx`, `AccountForm.tsx`: `/signup` and `/login`. `ResetForms.tsx`: `/forgot` and `/reset`. They use the studio's accounts.
- `components/Chrome.tsx`: menu, footer and the sections pages share. `Page` sets a page's colour, and the homepage changes it to match the sample business on show.
- `app/globals.css`: the look of the website, and the colours, type and buttons the studio builds on. `app/studio/studio.css`: the rest of the studio.
- `app/api/early-access/route.ts`: saved the old waiting list, through `lib/db.ts`. No page uses it now.

## What we are building

`docs/PRD.md` and `docs/BRD.md` are the product and business requirements. Two later decisions replace parts of them: ads are made only with Credstacks' own AI keys, and AI presenters are allowed when they are always labelled as AI-generated and never pose as a real customer.

## The studio

- `lib/studio/recipes.ts`: goals, headlines, settings, and the instructions written for the AI. People never see a prompt.
- `lib/studio/doc.ts` and `draw.ts`: the design of an ad and the one function that draws it. The editor, library and downloads all use it.
- `lib/studio/media.ts`: photo sizing and PNG/MP4/WebM export. Runs in the browser.
- `lib/studio/providers.ts`: fal.ai and OpenRouter, plus legacy FreeModel jobs. Add or swap an AI service here.
- `lib/studio/store.ts`: where work is kept: the person's account when signed in, otherwise their browser.

Every server-generated AI ad is made with Credstacks' own AI keys, set in Vercel (`FAL_KEY`, `OPENROUTER_API_KEY`). People never bring their own API keys, and no key belongs in this repo. The local free test workflow imports media files instead. The studio asks search engines not to list it.

## The engine

Makes a full pack (three image ads and an optional clip) from one photo, a name and a goal. It needs accounts to be on.

- `lib/studio/planner.ts`: reads the photo, plans the ideas and headlines, and checks each finished picture against the photo. Headlines with a price, number, discount or claim the person didn't give are dropped.
- `lib/studio/engine.ts`: the jobs and the allowance. Jobs are rows in `studio_jobs`. The request that starts a pack keeps working after it answers, then hands over to a fresh one before Vercel's 300-second limit.
- `lib/studio/frames.ts`: the frames a clip starts and ends on. It starts on the person's photo, filling a Story. On fal.ai it ends on the end card without its words (the photo in a rounded square on the brand colour). FreeModel takes no last frame, so there the clip fades into the end card instead. The words are drawn by the studio over the clip and on the end card (`drawEnding` in `lib/studio/media.ts`), so they stay sharp and can be changed.
- `lib/studio/story.ts`: product videos. Planning gives 3 concepts of 3 to 5 shots. With fal.ai set, a concept can have a voice (one spoken line per shot), music, and an AI presenter. Explicit UGC planning requires a talking presenter for every concept; automatic planning may offer at most one presenter concept. A presenter is an invented person, always labelled "AI-generated" on every frame, and never speaks as a customer ("I", "my" and reviews are dropped). The engine makes the voice first (ElevenLabs on fal.ai, with word timings for the captions), so each shot lasts as long as its line. It also makes the music (Sonilo) and one presenter picture, which every presenter shot starts from. Talking presenter shots use Kling Avatar unless they also require an end frame, which uses MiniMax H3 Max. The studio mixes the voice and music in the browser (`mixSound` in `lib/studio/media.ts`). Voices default to ElevenLabs' "Sarah" and "Brian". `STUDIO_VOICE_FEMALE` and `STUDIO_VOICE_MALE` in Vercel can name other voices, or give their voice IDs, such as Indian voices.
- `app/api/studio/packs/route.ts`: starts packs, tries a failed ad again, and gives the studio news. `app/api/studio/engine/route.ts` is the handover.

Every picture and clip, in a pack or on its own, comes out of the account's allowance. `STUDIO_FREE_IMAGES` and `STUDIO_FREE_CLIPS` set how much each account gets (0 when unset), and accounts listed in `STUDIO_TEAM_EMAILS` (comma separated) have no limit. Extra allowance is a row in `studio_usage`. Failed ads are given back.


## Studio accounts

Sign-in is by email and password. It runs inside the app (Better Auth) on the same Neon database as the sign-ups. Photos and clips go to Vercel Blob. Accounts switch on when `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BLOB_READ_WRITE_TOKEN` are all set (see `.env.example`). The Blob store has to be private.

- `lib/studio/server.ts`: sign-in settings and the check every studio route starts with.
- `lib/studio/account.ts`: sign-in from the browser's side.

- `lib/studio/mail.ts`: the emails for confirming an address and resetting a password, sent through Resend. They switch on when `RESEND_API_KEY` and `MAIL_FROM` are both set. From then on, the free allowance starts only after a person confirms their email, and that includes accounts made earlier.
- `/forgot` and `/reset`: password reset. It logs the person out on every device.
- Deleting an account, in the studio under Account, removes the person's files and then every row they own.

## Early access list

People who joined the waiting list before sign-up opened are in the `early_access` table of the Neon database.

Read the addresses in Vercel under Storage, or in the Neon console.

To change the database, add a numbered file to `db/migrations`. Each file runs once, on the next production build.

## Model selection

Set server secrets FAL_KEY and OPENROUTER_API_KEY on Vercel and redeploy. No public key variables. If only fal is configured, vision uses the fal router, and single-photo edits use Nano Banana directly. A legacy FreeModel key remains usable for old jobs or installations without fal. Never retry a rejected fal generation on another vendor.

- Planning and product comparisons use Gemini 3.1 Flash Lite. Text-only image requests use FLUX.2 Klein 9B. Standard reference edits use Klein at 800 × 1200, with Nano Banana 2.1 for complex subjects, presenters and one correction after a detected mismatch. The single-image route returns a credit on a failed comparison. With OpenRouter configured, packs also reject unverified images.
- Simple reveals and basic camera moves can use LongCat Distilled 720p. H3 Max handles complex motion, final story frames and standalone pack clips. Kling Avatar takes a presenter reference and the existing ElevenLabs speech. Existing H3 job IDs remain unprefixed. The lc_ and av_ prefixes preserve the poll and download route.
- Selection uses capability rules and published relative costs, not live quotes. Test product fidelity, motion and actual vendor charges on representative samples before opening allowances. Generated video still needs human review.
- Offline tests use Node 24 with tsx installed as a local test runner. Run `node --import tsx --test tests/routing.test.ts` from the project root. The tests mock network calls.

Production builds run `node scripts/provider-preflight.mjs` before migrations. Both credentials must pass read-only access checks (fal pricing and OpenRouter key metadata). A provider outage can block deployment. Preview and local builds skip this step. Run `node scripts/provider-preflight.mjs --check` to check configured credentials manually. This does not generate content or verify account balances.


### Free ad testing
Studio → **Free testing** is a local-only assembly and export workspace for static, video and UGC ads. It never submits a model request to fal.ai or OpenRouter and does not allocate or deduct clip credits. Signed-in accounts have separate browser-local draft keys; drafts are not cloud-synced. Clear the draft before sharing a browser profile.

For a UGC test, upload the genuine product image, enter only verified product facts, choose a local test direction, and copy each shot prompt into fal Agent separately. Check the allowance there before generating; fal Agent usage is independent of the API and Credstacks cannot verify or spend its daily allowance. Import three clips (9 seconds or longer, with decodable audio for presenter shots), preview their voice and product packaging, then export a 30-second ad using the existing design renderer. The three-second end card uses the original product image. The exporter preserves native audio and uses MP4/H.264/AAC or WebM/VP9/Opus when AAC is unavailable. This mode tests assembly, not the paid API integration or automatic label repair/lip-sync quality.

Production chat now distinguishes UGC ads (three creator-led concepts) and product video ads; static and motion designs remain available in the ad editor.
