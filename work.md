# Credstacks — development log

**Updated 2 January 2027 · Merged to main through [PR #65](https://github.com/Aashish3071/credstacks/pull/65)**

## 2 January 2027 · Simpler video editor and the iPhone "Decoder failure"

- Owner's report from an iPhone, 21:15 IST, on the live site: too many options, what is HyperFrames export for, and choosing a style ends in "Preview unavailable · Decoder failure".
- The editor now shows the styles, the video and one button (make the file, then download). Scenes, captions, sound, end card, size and the timeline are folded under "More editing". The HyperFrames export button is gone from the editor and the finished ad.
- Likely cause of the failure (not reproduced; no iPhone or Safari here): many video decoders open at once, 13 scene pictures plus a render that opened every scene and decoded each from the start of the file. Now decoding takes turns, each scene decodes only its own part, inputs are closed, and a decoder error is retried once before a plain message.
- The AI analysis now gets 8 frames instead of 6 and is told to count small, one-word captions: the owner's clip had them and they were missed.
- Logs from the owner's test (15:41 UTC): speech to words worked on the gateway (about $0.004 a call); FreeModel answered 402 (payment required) to the analysis, and the gateway (gemini-3.8-flash, $0.02) did it instead.
- Evidence: 153 unit tests and the typecheck pass; the CI editor browser test passes locally; a 390 px run with mocked speech and analysis ends with a download button. Not tested on an iPhone.

## 2 January 2027 · New studio layout, step 2 of 3 ([PR #65](https://github.com/Aashish3071/credstacks/pull/65), live)

- The owner's rule from 2 January, 20:08 IST: model first, user next. The engine makes and edits every creative; the person writes a prompt and does as little as possible. This step follows it.
- One storyboard page for product videos and UGC ads (`StoryboardPage.tsx`), replacing the chat page and the four-stage UGC director. The engine's first idea is already picked and every scene is written, so Generate is the only required tap. Another idea, a scene change (words, action, place, camera, light, and for UGC shot type, length and position), the end card words, avatar, voice, delivery, captions, music, scene previews and "ask for new ideas" are optional and saved to the account at once. After Generate the same page shows progress, Finish for failed scenes, Film again per scene, and the finished video with sizes, captions, end card variations and downloads (`FinishedAd.tsx`).
- The old page's product photo picker, product link import and earlier-brief list are gone from the storyboard; "Change the brief" goes back to the Studio page with the brief filled in.
- My ads: filters All, Static, Product video, UGC, Edited, Storyboards. Storyboards nobody has generated are listed with Continue; every tile names its kind. `#boards` opens the Storyboards filter.
- Edit a video: Auto is the default. The studio listens to an uploaded clip (the existing free speech-to-words call, 60 a month), cuts pauses longer than 1.2 seconds, writes the captions and picks a style from the words by rules (`auto-edit.ts`: price or offer → Billboard, how-to or list → Notes, fast talk → Gold, otherwise Layers). A generated video keeps its words and only gets a style. One Undo takes it all back. "No style" is still there.
- Owner's report, 2 January 20:23 IST: styles "just add some line" on an uploaded clip. Cause: the preview has no accounts, so the clip couldn't be listened to, and a style with no words drew only its decoration. Now a style is not put on a video with no words, and the studio says why. The owner then chose free checks over paid AI ("Captions, cuts and pauses"). Auto now also, on the device and with no model: finds words already burned into the picture (sharp light-dark steps in bands of 8 sampled frames) and then keeps them and adds no captions or style; splits the clip where the picture changes (colour summaries every half second); and cuts pauses from the loudness alone when speech-to-words is unavailable (`loudSpans`, `textBands`, `sceneCuts`, `splitAtCuts` in `auto-edit.ts`; `looksOf`, `clipSound` in `media.ts`).
- Owner's decision, 2 January 20:38 IST: pictures and video go through Vercel only; every other AI task uses their FreeModel key. The owner's model list (20:47 IST) has no speech model, so speech to words stays on AI Gateway (openai/whisper-1). `think` (planning, checks, video analysis from frames) calls FreeModel (`freemodel.in/v1`, OpenAI-style) when `FREEMODEL_API_KEY` is set and falls back to AI Gateway if it is missing or fails. A check that sends a whole video file still uses the gateway. Voice and music stay on the gateway. Models are settings: `FREEMODEL_TEXT_MODEL` (default gpt-6.2-astra) and `FREEMODEL_VIDEO_MODEL` (default gpt-6-luna), both on FreeModel's free plan (1M tokens a month). The key is not yet in Vercel. Risk raised with the owner: FreeModel's terms appear to bar passing its access on to others.
- AI video analysis (`/api/studio/look`, `clip-look.ts`): Auto sends 6 frames (about 384 px, around 200 KB in all) and each scene's spoken words. The model says whether captions are already burned in (it overrules the device's guess), picks a style with a one-line reason, and may drop silent scenes that are blank or botched; a scene with speech is always kept. It never writes words. It counts against the same 60-a-month allowance as captions from speech. If it fails, the rules decide as before.
- Evidence: 153 unit tests (9 new) and the typecheck pass; the browser check above was repeated with a simulated analysis answer (style and reason shown, a silent scene dropped, a spoken scene kept). No real FreeModel or gateway call was made; this workspace cannot reach freemodel.in. Earlier: 152 unit tests (8 new) and the typecheck pass. Browser check on two made-up 10-second test clips (two scenes, a 2.5-second pause, one with a burned-in caption), with speech-to-words failing as on previews and with simulated words: the cut at 5 s was found both times, pauses were cut (2.5 s from loudness alone), the captioned clip was left without our captions or style, and the plain one got captions and Layers. Detection thresholds are tuned on test clips only, not on real ads. Earlier evidence: 151 unit tests (7 new) and the typecheck pass. Local Chromium at 1280, 820, 390 and 320 px with a mocked signed-in account and mocked storyboards: filters, Continue, picking an idea, changing and moving a scene, changing the avatar, all saved; 0 layout issues. The CI editor browser test passes locally. Auto edit ran on a 5-second clip with simulated speech: 1.9 seconds cut, captions written, Billboard chosen. No AI was called and nothing was paid.
- Outstanding: a real signed-in run, real speech recognition on real clips, whether the style rules suit real ads, and a physical phone.
- Merged 2 January, 21:07 IST, on the owner's "Let's test it" after adding `FREEMODEL_API_KEY` for Production: `f1d948a37de8613e35e91bfad2fd8cc5dda359c9`. Vercel production deployment `dpl_Gc3xdqKpFLPxMxUrghCNAyY5H4uQ` is ready, the test run on main passed and no runtime errors were logged just after release. credstacks.com was not opened from this workspace. FreeModel has not yet answered a real request; the owner's first Auto upload is the test.

## 2 January 2027 · New studio layout, step 1 of 3 ([PR #63](https://github.com/Aashish3071/credstacks/pull/63), live)

- The owner approved the layout in the "Studio layout preview" on the current design. Step 2 is one storyboard page and My ads filters. Step 3 is one editor layout.
- Menu: Studio, My ads, Brand. Brand opens the brand kit, which no page linked to before, with Products, Avatars, and Logo & colours. `#avatars` still works. The old side menu, its search and the unreachable default-narrator list were removed; saved data is not touched.
- Studio: one question with four choices (Static ad, Product video, UGC ad, Edit a video). One row under the prompt replaces the two collapsed sections: Product, Avatar, Look, Ads or Length, Brand, Language. Each button shows the current choice and one opens at a time (`Choices.tsx`).
- Look offers the shot library by name. Auto is the default, with up to three, one of each kind. The choice is added to the advertiser's brief for static ads, variations, storyboards and Assist.
- Length asks the product video planner for about 15 or 30 seconds. The storyboard still shows the exact length and price before payment.
- Edit a video is part of the Studio page: upload or pick one of your ads, and choose a style there. The editor puts the style on when it opens.
- Evidence: 144 unit tests, the typecheck, and local Chromium runs at 1280, 820, 390 and 320 px with no AI, no account and no paid calls. Outstanding: how well real AI follows a chosen look or length, a signed-in run, and a physical phone.
- Merged into main as `b62c3276ad2e09e8b20ad875aaa59b9aec4fe511` on the owner's choice "Go live and build step 2". All pull request checks passed, and the production deployment and the tests on main succeeded. The live pages were not opened by hand.

## 2 January 2027 · Faulty quality checks ([PR #59](https://github.com/Aashish3071/credstacks/pull/59), live)

- From the product audit. Studio screens are unchanged, except that an ad whose product check couldn't decide now carries the existing "Not checked automatically" note in My ads.
- Speech check: number words equal digits, and UK/US spelling, okay/OK, rupee amounts, Hindi in Roman or Devanagari letters and near-miss hearing of a capitalised brand name no longer fail a correct recording. Missing, extra or changed words and numbers still fail.
- Label checks (pictures, presenter holds and clips): capitals, spaces and punctuation are ignored. Letters, numbers, decimals, % and + are not.
- Claims check: lines such as "Works best on damp skin", "mess-free" and "rinse it off" are kept. Unsupplied best, free, guarantee, cure, discount and number claims are still dropped.
- Normal static ads are now compared with the product photo (shape, label, hands). A known mismatch is remade once at our cost, then refunded. An undecided check delivers the ad with the note. This adds one vision call per static ad with a photo, already counted in `staticCost`, and some waiting time.
- Accounts in STUDIO_TEAM_EMAILS no longer meet the monthly concept limit. The per-minute limit stays, and other accounts are unchanged.
- Evidence: 131 unit tests and the typecheck pass with simulated AI answers only; zero paid model calls. Outstanding: real static ads from a labelled product to measure how often the new check remakes or refunds, real Hindi and English voice recordings.
- Merged into main as `962035cbb426785fcc96544c8ee89121603f7f51` on the owner's choice "Merge and build step 1". 143 unit tests and all pull request checks passed after main (PRs #60 and #61) was merged in. The browser check froze while installing ffmpeg on its first run and passed when run again. The production deployment and the tests on main succeeded. The live pages were not opened by hand.

## 2 January 2027 · Video timeline and native QA ([PR #57](https://github.com/Aashish3071/credstacks/pull/57))

- PR #56 production verified with the supplied 18-second vertical StacksGPT reel (1080×1920 H.264/AAC, 3.2 MB). Imported to a signed-in Studio account, added caption, trimmed to 15 seconds, rendered and downloaded, saved a separate edited copy; desktop HyperFrames playback advanced to 9/15 seconds. Output 15.02s, 1080×1920 VP9/Opus WebM; full FFmpeg decode and caption frame passed. No black interval or added audio gap detected. Source RMS -32.09 dBFS and silence near end; edited RMS -31.31 dBFS, Bloodshot reported no silent interval. MP4 encoding unavailable in this browser; actual iPhone Safari pending. Zero paid model calls.
- Added duration-based thumbnail timeline, uploaded-shot split with source offset, per-clip/source/voice/music gain control, and simple local message commands (not general AI conversation). Both generated product/UGC storyboard results use one direct edit entry. Generated narrated shot splitting remains unavailable until voice/cue timing support is implemented. Unit tests, Vercel preview, work-log check, native Bloodshot/FFmpeg and desktop/mobile-width browser CI passed at implementation commit `55f6bb6881fb69a6370a23f27bd87ff67f2eabd7`. Browser CI exercised split, local editing commands, audio controls, export and saved-copy reopening. Mobile viewport tests are not physical iPhone testing. PR #57 merged as `4d55e4c8fdd2ce3d21b314f691e129493081538b` after all checks passed; production deployment verification follows.
- Native Bloodshot v0.1.2 signature-verified installation succeeded. Source cuts at 3, 6, 11, 15s and trimmed export cuts at 3, 6, 11s. Local three-second fixture accurately found 1s and 2s. Reports RMS, peak and silence intervals in addition to cut comparison. Added pinned signed native CI test on synthetic footage. Native server-side deployment still pending; no user assets in repository.
- Next: iPhone hardware testing, advertising-compatible MP4 output on all browsers, generated-shot editing and AI natural-language refinement, optional private render/QA worker.

## 2 January 2027 · PR #56 merged

- Merged as `5fb19765f675813fc2585e6608a0ea305b247020` after all GitHub checks and Vercel preview passed. Production and actual uploaded footage verification follow.

## 2 January 2027 · Compact Studio and uploaded video editing ([PR #56](https://github.com/Aashish3071/credstacks/pull/56))

- Simplified the creation workspace: direct static/product/UGC choices, one composer, prompt Assist, native size selector, optional logo/creative settings and collapsible product details. Added a separate Edit a video route and entry from My ads.
- Import one to five genuine MP4s (50 MB per clip, 100 MB total, 60 seconds total). Inspect picture and audio codecs before upload, store privately with existing account storage, and open the timeline with native source audio. The source clips stay unchanged; edits can be saved as separate copies. No AI generation credits required. Browser video encoders may export WebM if H.264/AAC is not supported.
- Uploaded clips support reorder, tail trim, captions, placement format, optional end card, live HyperFrames source preview, ZIP and rendered download. Audio is decoded, trimmed and mixed according to the new timeline. Existing generated video behavior retained. No creative rules or templates added.
- Added unit tests for upload constraints, aspect selection and non-destructive editing; added a no-credentials browser workflow generating two synthetic local MP4s to exercise upload, responsive controls, preview, editing, exporting and reopening. Passed all GitHub tests, offline video QA, work-log check, and Vercel preview for implementation commit `6f8d6b98e752c40c098870e7db2d0d337d52567a`. Browser CI passed at 320, 390 and 1280 px, uploaded two synthetic two-second clips with test audio, verified player readiness, reordered, captioned, trimmed, exported a three-second file with audio and successful full decode, and reopened its saved edit. [Browser CI](https://github.com/Aashish3071/credstacks/actions/runs/53283948596). No AI credits used. Live signed-in storage, real iPhone Safari and longer real footage remain unverified.
- Scope: no new paid generation, native Bloodshot test still pending. This stage is editing rather than AI regenerating an uploaded video's shots.

## 2 January 2027 · PR #55 merged

- Merged as `23ddd061f77b128c8c193cc262952146f1e55708` after all final GitHub checks and Vercel preview passed. Native Bloodshot comparison remains pending; no AI generation credits used.

## 2 January 2027 · Embedded video preview and resume improvements ([PR #55](https://github.com/Aashish3071/credstacks/pull/55))

- Added an optional locally served HyperFrames Player 0.10.87 (Apache-2.0) to the timeline, with shot seeking and cleanup of private Blob URLs. Existing rendered preview, MP4 and offline HyperFrames ZIP exports remain available. The live player is a source preview, not an exact final render.
- Saved measured narration, cast/reference/hold images and music as they complete, to reuse on resume. Explicit reshoots can now include product-video shots and request a fresh opening frame without losing the previously accepted clip if a replacement fails.
- Added an opt-in Bloodshot native QA adapter alongside FFmpeg metadata, decode and scene-cut checks, plus a credit-free CI fixture. Bloodshot v0.1.2 source is MIT; bundled native FFmpeg license obligations are documented. The native binary download was unavailable locally; its comparison is not yet verified or deployed.
- Verified with synthetic footage: embedded player ready and seek to 1.5s showed the second scene and caption. Strict HyperFrames CLI render produced a 3-second 360×640 H.264/AAC MP4; full decode, cuts at 1s and 2s and non-silent audio confirmed. FFmpeg baseline fixture passed. Initial full repository CI, FFmpeg fixture, work-log and Vercel checks passed; repeat checks on privacy hardening follow-up passed. The player also passed the local restrictive CSP test. Real 30-second/mobile video validation remains pending. No AI generation credits used.
- No new predefined creative templates or design constraints. Remaining: verified native Bloodshot comparison, production mobile editor test, paid video quality/cost validation, further conversational video editing and campaign variants.

## 2 January 2027 · PR #54 merged

- Merged to main as `ac4bbe70b70712dd6985f7156c070602f802c66d` after passing all PR checks; production deployment verification pending at log time.
- Next phase: avatar consistency, product handling and label accuracy, continuous speech/lip-sync, shot-level resume/regeneration; evaluate embedded HyperFrames rendering and Bloodshot against the existing pipeline with local fixtures before paid video tests. Bloodshot is not yet integrated. No generation credits used for this merge.

## 2 January 2027 · Video timeline and reusable avatar profiles (PR #54)

- Added an in-Studio video timeline for finished multi-shot UGC and product videos. Reorder scenes, trim scene tails (preserving measured speech; unmeasured narration is not trimmable), edit captions and end-card headline/CTA, toggle background music, undo/redo/reset, update playback preview and download. Saving an edited copy keeps the source ad intact. The editor also exports the edited HyperFrames project.
- Custom avatar appearance and voice briefs can be saved, edited, reused and removed in the avatar library using existing account-scoped storage. A saved brief is not a rendered identity; reuse a checked completed UGC presenter for an established face and voice.
- Tests: eight isolated credit-free tests passed for timeline editing, casting, shot prompts, composition and ZIP/WAV helpers. Corrected stale storyboard fixtures and error assertions found in the first full CI run (112/116 passed). Full GitHub tests, Next.js typecheck, work-log check and Vercel preview passed on `91d39c4`.
- HyperFrames CLI 0.10.87 (Apache-2.0) installed only in temporary test workspace: generated non-AI composition passed lint with no errors/warnings. Actual strict CLI render passed: 3.000s, 360×640, 90 H.264 frames, AAC audio, full FFmpeg decode without errors; sampled frames matched blue, red and white scenes, and audio was non-silent. Temporary Chromium binary used after system Chromium failed. No production dependency or deployment added. Native embedded HyperFrames Player and render worker remain future work.
- No provider credits used. Next: validate browser editor on mobile, measure a separately approved real product video and 30-second hands-on UGC generation. Do not claim commercial video quality or costs until actual renders are verified.

## 2 January 2027 · Avatar, UGC and product-video foundation (merged)

- New Avatars Studio destination: browse the existing fictional reference portraits, reuse an identity from a completed UGC project (server validates ownership and retains its voice), or describe a custom fictional adult and choose a voice. The casting choice carries into the UGC brief and all planned concepts; selecting an avatar alone does not invoke a paid model. The custom preview is generated with scene previews/render, not a fake pre-existing asset.
- Talking shots now prepare a shot-specific checked presenter/product opening keyframe following approved camera, action and lighting, then use it alongside the identity sheet and original product for the speech-driven clip. Persist the keyframe in the shot job; the existing frame reviewer has at most one corrective image attempt, and rejected clips remain resumable. This adds one image and vision review per talking shot (up to two if rejected); provider cost is unmeasured and Studio credit estimate is unchanged pending measurement. No preset shot sequence introduced. Product videos retain the independently checked keyframe/motion workflow from PR #53.
- Both finished UGC and product videos now expose an offline HyperFrames project ZIP: timed scene files, timed captions, mixed audio, dimensions and product end card. No new model calls, package dependency, external upload or Vercel render deployment. The HyperFrames browser editor/renderer itself is not embedded or verified yet. Bloodshot MIT and HyperFrames Apache-2.0 license review recorded in docs/open-source-video.md. No Bloodshot code imported. Diko AI Film Director evaluated as a potential planning reference; no confirmed commercial license, so its skills/code were not incorporated.
- Local isolated tests cover casting, shot prompts, timeline duration/escaping, ZIP CRC and WAV samples. Full CI/real HyperFrames rendering and mobile device checks pending. No generation credits consumed. Next: validate actual HyperFrames CLI with local fixture and build in-product timeline, then run one separately approved real product video and UGC test before expanding voice/avatars or enabling paid launch claims.

## 2 January 2027 · Production verification of PR #52 and video-quality release PR #53

- PR #53 merged into main as `cac9bda4f86c847b632764c8e1d9960c9368c6da`; Vercel production check passed ([deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/9aW7XjiqXZ62MCooNDzCvn6pEBzQ)). Four targeted local tests passed before merging. Real video generation is not yet verified and requires a separate approved video budget.
- PR #52 live test completed with four approved image credits (three independent 4:5 Feed executions and one 9:16 Story/Snap adaptation), using the same SUGAR product URL, saved original mark, blending requested and short prompt “Generate an Instagram ad”. All four completed and are saved in My ads, without retries. The owner account has unlimited Studio allowance; actual Gateway monetary charges were not measured.
- Outputs: [Feed 1](https://www.credstacks.com/studio#edit-2d752fed4da244c6904efa67), [Feed 2](https://www.credstacks.com/studio#edit-09e444bf915ffb3b533a1ae3), [Feed 3](https://www.credstacks.com/studio#edit-e63027421609a8891f40de1e), [Story/Snap](https://www.credstacks.com/studio#edit-d68c57a53da3994a62f47a7c).
- Diversity partially passes: different hooks (“Swipe. Blend. Done.”, “Full coverage that feels like air.”, “Perfect Match.”), typography and positions, but all three retain beige/cream swatches, centered or angled packshot, small benefit icons and similar editorial treatment. Not sufficient for professional campaign-level variety. Feed 3 and Story have a clearly legible white original mark on the brown swatch, not covering the packaging; both show explicit local-contrast fallback warning because subject/text clearance was not verified. Feed 1 and 2 thumbnails suggest the logo may overlap the pack; do not claim automatic placement is fully solved. Investigate the vision fallback and improve diversity through independent, prompt-led art direction, not predefined style rules.
- Story preview shows edge-to-edge 9:16 composition with no blank letterboxing or clipped headline, preserves copy and mark and has a separate saved version. Original and adapted artwork are closely related. Actual exported PNG dimensions and mobile placement safe areas not verified in this run.
- Next production milestone: one 15s product video and one 30s UGC from a real listing with separate credit approval; inspect true product motion, label accuracy, continuous speech, lip sync, natural hands, shot transitions, playback and cost. No live video render in this entry.



## 2 January 2027 · P1/P2 first video-quality increment (PR #53, merged)

- Product video shots previously passed through immediately after generation without a motion review. They now use a final-clip review of the approved observable action, camera framing/movement, product shape, visible print, hands and unintended text. Intentional camera-only or static shots are valid when requested. A failed shot returns its Studio credits and retains completed shots for resumption; no automatic additional render from this review.
- Product shots now animate from their own approved checked keyframe without forcing the final model shot into an artificial end-card transition; the existing independent product end-card assembly remains. No predefined sequence or camera preset is introduced.
- UGC talking shots now use the reference sheet and held image as identity/package/scale evidence, not instructions to repeat the same room or pose; the approved setting, framing and hand action drive each shot. Both hands may interact naturally with one product, without a third hand. Completed clips receive an explicit action/camera check as part of the existing vision review. Product narration receives the same script/timing check previously used for non-talking UGC footage.
- Both paths check video track metadata and planned slot duration before accepting a clip. This is a preflight, not proof of full decoded playback. Existing voice-first timing, finished-shot persistence and retry billing remain; no provider/model switch or new direct provider credentials.
- Four targeted local Node tests passed. No live paid video generations were submitted. Product motion review adds one metered Gateway vision request per product shot; production quality, provider cost, actual playback, voice continuity and model compliance need measurement. Full P1/P2 remain in progress, including shot-specific checked presenter frames, native speech consistency and end-to-end export/physical device testing.


## 2 January 2027 · Intelligent original-logo placement and independent creative execution ([PR #52](https://github.com/Aashish3071/credstacks/pull/52), merged)

- Vercel preview status passed. Merged to main at `710a75015a10fe33d6cb64a425e383a476fdb1e1`; production deployment check passed. Live composer loaded, product URL import returned a reference image and product details for the SUGAR Ace of Face Foundation Stick. Selected saved logo, blending, original movable mark and three independent Feed executions with exact short brief “Generate an Instagram ad”. Generation not yet submitted: awaiting per-run credit cap. No image or video credits consumed; output quality not verified.

- Production learning from PR #51: local average contrast favoured a dark product, so the original white logo obscured its packaging; landscape also had weak contrast. Similar beige palettes and split layouts persisted across independent pitches.
- Exact-logo mode now analyses the finished generated image for protected content (products, people, copy, CTAs and foreground graphics), then scores candidate positions on the actual export canvas using alpha-aware per-pixel contrast, local image detail and safe placement insets. It tries modest scale reductions if needed. The original logo is unchanged and remains movable. If the model analysis fails, the image still completes with a local contrast fallback and an explicit verification warning. If the image is crowded or the mark is difficult to read, the editor warns rather than claiming success. Applies to original generation, revisions and AI size adaptations. AI-blended mode remains available and gets contextual placement guidance without a fixed layout.
- This exact-logo mode introduces one additional metered Gateway vision call after image generation (no extra image render, no silent retry, no additional Studio image credit). Its provider cost and latency still need a production measurement.
- For two/three ads, the planner now supplies independent product-specific concepts, hooks, compositions, typography and visual treatments. Each selected pitch is passed as the execution for its particular image, subordinate to the advertiser's instructions. Optional campaign consistency remains available. No historic ad memory, style presets, predefined creative template or autonomous audience research. Single-ad generation does not require an extra planning round.
- Six local Node tests passed: protected product, text and CTA, crowded image warning condition, contrast and malformed regions, transparent logo, and independent pitch parsing. At PR preparation no live images, credits or video renders had been submitted. The PR is now merged and production build passed; live image verification is pending. Real product/logo fidelity (including multicolour marks), diversity and generated resize quality must be checked after deployment. Next: resolve concept allowance messaging, finish static release QA, then focus on actual product-handling UGC, product video motion, consistent voice/lip sync, shot continuity and playable exports.


## 1 January 2027 · Static creative fidelity and review ([PR #51](https://github.com/Aashish3071/credstacks/pull/51), merged)

- Preserve prompt-led design. Optional original-logo mode retains the uploaded artwork as a movable layer. The first position uses local contrast and image detail, with no style library or fixed creative layout. Verify each mark visually, especially multi-colour marks. AI composition remains available.
- Suppress conflicting original prompt text during revisions, ask for whole-phrase replacement across type styles and compare the prior image and requested changes during an explicit review. Review includes spelling, claims, branding and placement readability. No silent paid retries. Added small-size placement preview and improved independent variant instructions.
- Capture editor history at event time to prevent a deferred updater reading the changed document. Preserve original marks outside flattened revision and resize references.
- Exposed Google landscape (1.91:1) directly in the static composer. All 38 targeted tests passed across Assist, static art, product protection, placements and creative quality.
- Local touch tests passed at 320, 360, 390, 430, 768 and 1366 px in Chromium. Checked landscape selection, switching back to Feed, Assist review and edits, original-logo rendering, Undo and Redo, Look and Words, final review, 1080 × 1350 PNG preview, 180 px readability and placement guides. No horizontal overflow observed.
- Local tests simulated account, storage and AI responses. The Vercel preview required a connected Studio account for Assist and product import. At the time of preview testing, no production tests or credits had been used. See the subsequent production verification below.


### Production verification (1 January 2027)

- Merged commit `2da3e309e29f73b3b3ab0e7d435330f876ab34cd`; Vercel check succeeded. Confirmed the production composer exposes 1.91:1. Six image credits submitted and six returned; no retries, purchases or video renders. Product import and two-variant planning completed; final-ad review returned “Concept allowance reached” even though the image balance showed Unlimited. Conversational discussion/Assist were therefore not verified in this run. Direct natural-language image editing was verified independently.
- SUGAR foundation from its official URL, prompt “Generate an Instagram ad”, two independent Feed variants, saved original SUGAR mark and blending enabled. Both retain recognizable stick packaging and distinct headlines/type treatments (“Swipe. Blend. Set.” and “Feels Like Air. Covers Like a Pro.”), but both use warm neutrals and a similar product/copy split. Both automatically placed the white original logo over the actual product label. The logo layer exists and can be selected separately, but position quality fails; contrast heuristic favored the dark product. No unsupported claim certification was performed.
- Variant 1 native AI adaptations saved as separate projects, Story/Snap 1080 × 1920 and Google landscape 1200 × 628. Both edge-to-edge, no letterboxing or obvious stretching, headline and product carried across. Story repeats the logo overlap; landscape places white mark on a pale background with weak contrast. Small text is less readable at reduced sizes. Layout adaptation passed; logo placement needs improvement.
- Fresh fictional KOPA prompt-only Feed (1080 × 1350) with exact “Coffee on the go.”, then direct revision to “Beat the queue.”. Entire old headline removed, new headline correct and packaging/composition/other copy visually consistent. Original and revision both saved. Words and Look opened; added temporary headline, Undo removed, Redo restored, Undo returned to the original state. No paid retries.
- Six actual PNG downloads inspected and dimensions verified. Assets in My ads: SUGAR Feed 1 `ef24de92e0a708b543c01e0b`, Feed 2 `bbf2b1e098dc46f6efe15c0b`, Story `124bf9904a1134688ca5c993`, landscape `46275b998be9ea9e5e06c342`; KOPA source `711f7b11739417e412ac9420`, revision `5a26c96e333ecc06622e3746`. Exports also saved in Credstacks UGC Library.
- Next: improve logo placement using product/text exclusion and contrast across the final frame, keep original mark pixels, preserve optional user control and avoid fixed compositions; resolve concept quota behavior and evaluate actual model diversity. Direct edit and platform resize are usable but static quality is not universally launch-ready. Move video implementation forward in parallel; no live video quality claim until renders are verified.

Merged #37 (5eee3d9) into main, retargeted #38 to main and merged it (016eac6). Both Vercel previews passed.

## 1 January 2027 · Production checks after PR #50

Six image credits submitted across three Feed originals, one revision and two AI adaptations. Associated planning covered two Assist drafts, ad discussion, quality review and two video briefs. No video render or purchase. The account displayed Unlimited so this records displayed action costs, not an invoice.

- NOVA sneakers — Assist expanded the short brief into editable art direction. Removed placeholder guidance and accepted the draft before generating. A second bakery draft was cancelled and preserved the short brief. Generated names truncate long prompts mid-word.
- NOVA Feed 1080 × 1350, Meta Story / Snap 1080 × 1920 and Google landscape 1200 × 628 exported at exact dimensions. Both variants fill the frame and preserve the headline and shoe. Check Story CTA clearance and small landscape copy before placement. No platform upload tested.
- KOPA iced espresso — direct prompt and separate chat revision exported at 1080 × 1350. Compare versions opened. The proposal specified replacement with “Beat the queue.” The render retained “Coffee” above the new line. The can and splash look convincing but the copy fails acceptance.
- SUGAR Ace Of Face — link imported the image and facts. Saved logo with blending enabled produced a 1080 × 1350 ad. Review caught a missing circular emblem in the header and extra descriptive copy. Change logo retained blend mode. Look exposed style controls. Words added a headline. Immediate Undo left the test headline visible, so it was cleared manually and verified empty after reload.
- Both planners returned three concepts. Product video estimated 11–12 credits for 18–19 seconds. UGC Custom with Maya reached 30-second review at 15 credits. Saved a revised script and camera direction for the 13–21 second application shot. Actual video, audio and hand accuracy remain unverified.
- Local touch Chromium fixture using main CSS and reconstructed composer markup at 320, 360, 390, 430 and 768 CSS pixels showed no horizontal overflow. Tested control centres were reachable and controls at least 44px tall. Changed ratio, filled draft and tapped Use prompt. This excludes React wiring, real mobile Safari, device keyboard and authenticated mobile rendering.

Next verify headline replacement, uploaded mark fidelity and unsupported copy against the finished pixels. Reproduce Undo after input blur. Check real mobile and ad placement overlays. No automatic retries or preset creative styles.

## 1 January 2027 · User-led creative production (merged #50 at b684d11)

### Product direction agreed

- Credstacks is an AI advertising production studio, not a marketing research agency, a template editor or a general-purpose storytelling tool. Start with a prompt, product URL or reference image; make static ads, product videos and creator-led UGC. A simple brief should be sufficient. The user determines what to advertise and what style, copy, benefits and details to include.
- Remove advertising psychology/customer profiling and autonomous visual research from the launch scope. No automatic creative memory, style rotation, campaign research or mandatory pre-generation strategy step. Explicit reference analysis and deliberate campaign continuity can remain optional.
- Lessons from prior generations and the creative bootcamp discussion: design is more than a product cutout and text; typography, logo, hook, composition and art direction have to form one creative. Advertising adaptations need true native compositions for each placement, not distorted art or padded feed exports. UGC needs a consistent creator actually showing and using the product, with motivated camera angles and continuous intelligible speech, not interchangeable talking heads, static product inserts or extra hands. These are quality goals, not preset aesthetics. Product labels, source facts, voice continuity and correct logo identity remain factual/technical quality concerns.

### Changes shipped

- Assist is an optional Gateway prompt-writing request for static, product-video and UGC briefs. It uses the current user prompt, format, placement, product facts and attached product/logo only. It returns a draft the user can edit, accept or cancel. It consumes one existing concept round (requires an available image credit but does not spend one); it never starts image or video generation. Generate or Preview concepts remains an explicit user action. Changing the brief invalidates a stale draft.
- Static model-only composition remains the default: the model creates complete artwork, copy and logo as one image. Creative instructions prioritize user direction; no inferred customer profile or mandatory design pattern. Optional editable layers remain available; their automatic planning no longer retrieves recent campaigns or fixed creative categories. Direct landscape selection retains its native ratio.
- Conversational changes and quality reviews focus on the requested edit, design coherence and source evidence. The user can change or remove a logo or its blending preference in AI Edit and generate a separate revision while preserving the original. Logo blending is an art-direction instruction, not a guarantee that a model reproduces every mark perfectly.
- Dynamic storyboard/script instructions use the submitted prompt and product facts, with camera starting and ending framing, motion, light, product interactions and dialogue coordinated. The engine no longer sends history unless reuse style is explicitly chosen. No generic fallback storyboards when model planning fails. UGC clip prompts no longer force a single crooked phone look or predetermined talking-shot camera moves. The presenter can use first-person language to describe visible actions, without invented experience or testimonials. Existing single-presenter, shot-duration, audio, anatomy and product-fidelity checks remain to support working renders and accurate ads. Existing Auto/Custom review, credit estimates, previews and resumable render pipeline are retained.
- All provider requests continue through the existing Vercel AI Gateway implementation. No new billing or model provider.

### Verification and remaining work

- 42 local regression tests passed, plus mocked API and composer checks, including Assist's ordered references, draft-only response, blank-input rejection, zero image credit spend, model-only creation, reference validation, edit/refund, UGC timing and no silent generic storyboard fallback. Component bundle compiled. Desktop/mobile browser interactions could not be executed: the local Chromium launcher has no installed browser binary. The partial typecheck still reports existing missing provider/media dependency errors; Vercel preview passed for the implementation in PR #50 (7300c53).
- No live model submissions or credits spent in this change. Confirm Assist review/cancel/apply on mobile and desktop; generate prompt-only and product-linked ads with exact logos and text, test conversational changes and native sizes. Run a fresh 30-second UGC product demo with approved storyboard and verify actual voice, playback, label, anatomy, product usage, latency and cost. Then evaluate commercial launch readiness. Do not claim output quality or reliable launch until validated.

## 31 December 2026 · Native AI placement resizing (merged #49 at 654b1ee)

- AI resize takes the original composition, product and available logo into a single Gateway request per new shape. Meta Stories and Snapchat share 1080 × 1920. Google landscape exports 1200 × 628. Same-shape exports reuse the artwork. Download offers saved versions and an optional free fit with margins. Check saved copies after editing an original.
- Model output with an incompatible ratio is rejected. Exact wording, product fidelity and full bleed still need visual review.
- Vercel preview passed. 37 local tests passed. Chromium with simulated generation verified that Story and Google landscape used the Feed source, duplicate square sizes shared a cost, and free fit spent nothing. Tested widths 320, 390, 768 and 1440.

### Live production verification

- Five 1080 × 1350 Feed exports using “Generate an Instagram ad” with Homesick New York Candle, Allbirds Wool Runner NZ, boAt Rockerz 450, Blue Tokai Vienna Roast and SUGAR Ace Of Face Foundation Stick. Used the saved logo with blending for SUGAR. Five initial requests and two AI resize requests, no retries or purchases.
- SUGAR Story/Snap (1080 × 1920) and Google landscape (1200 × 628) filled the frame. Landscape changed the feature column into a row and Story extended the background artwork. The logo, headline and CTA remained readable. Reopening Download reused both saved sizes without another generation. Three-file ZIP extracted and its Feed file matched the first export byte for byte.
- Remaining risks include repeated warm palettes and left-aligned copy across categories, small text on Google, and Story branding and CTA close to app controls. Verify claims and placement overlays before publishing. No ad network uploads.

## 31 December 2026 · Advertising placements and creative direction (merged #48 at b8915e9)

- Static resizing now fits the original proportionally and samples border colours for a smooth background. Removed stretched one-pixel strips in the full artwork and protected photo paths. Existing manual crops remain intentional. Reset with Fit full artwork.
- Download offers Meta Feed, vertical Meta and Snapchat, social square, Google landscape, square and portrait, plus custom dimensions. Preview the actual PNG files with optional approximate guides and save individual images or one ZIP. No credit charge. Large margins need human review, especially portrait artwork on horizontal canvases. True scene extension and text reflow require a separate AI adaptation. The editor offers this for Feed, Story and Square. Video export is unchanged.
- Single generation uses the current brief, buyer motivation and evidence for claims. No automatic history inspection. More options supports analysis of an uploaded ad or one deliberately selected campaign image. Review and edit the resulting direction. Sets can explore distinct ideas or carry one campaign identity across different executions. Claim review asks for supported, contradicted and unverified wording separately. These are model instructions, not a guarantee of accuracy.
- Validation used five existing production Feed PNGs. All 35 local Chromium renders (six presets plus a custom size each) retained the original pixels within one channel level of a proportional reference. All five ZIPs unzipped successfully. The download sheet with a local test fixture passed at widths 320, 390, 768 and 1440, including an actual four-file ZIP download and invalid size handling.
- 36 local tests passed. Mocked API checks covered reference analysis, duplicate pitches, campaign and independent variants, and factual review. The partial local source checkout cannot fully typecheck unrelated provider and video dependencies. Use the Vercel build for the complete project. No new paid generation. Live model quality, physical iPhone and advertising platform uploads remain unverified.

## 31 December 2026 · Mobile upload fix (#47, 8aabce8)

Moved reference selection to a dedicated button and confined invisible file inputs to their own upload controls. Verified Story, Square and Add link in the preview. Physical iPhone check pending.

## 31 December 2026 · Production verification after #46

- Submitted “Generate an Instagram ad” once each for Homesick New York, Allbirds Wool Runner NZ, boAt Rockerz 450, Blue Tokai Vienna Roast and SUGAR Ace Of Face. Used the saved logo with blending for SUGAR only. Five image credits, no creative memory or paid adaptations.
- Exported all five in Feed (1080 × 1350), Story (1080 × 1920) and Square (1080 × 1080). All 15 dimensions passed. Fit preserves the full ad but stretches edge pixels into visible bands. Full placement-specific recomposition remains untested. Google landscape support is outstanding.
- More variety in the product scenes and type, especially boAt. Recurring feature icons, dense copy and similar warm palettes remain. Check Blue Tokai sourcing language against the blend before use.
- Mobile report tracked in #47. Opening More options exposed an unbounded file input over other controls. The preview uses a dedicated reference button. Desktop Chrome confirmed zero-area hidden file inputs and working Story, Square and Add link controls. Physical iOS Safari verification pending.

## 31 December 2026 · Five-category production test and Studio follow-up (merged #46 at 8636d02)

Five 1080 × 1350 exports from the same “Generate an Instagram ad” prompt covered a Homesick candle, Blue Tokai coffee, SUGAR foundation, boAt headphones and Allbirds shoes. Only SUGAR used the saved logo. Five memory analyses recognized recurring patterns. All outputs repeated the warm split composition, serif headlines and small feature icons. The first two reviews completed. The footwear review flagged the wordmark. Studio exhausted the separate monthly concept allowance on the third review.

- Removed the model-only checkbox and recent-ad analysis from the composer. Single ads use the current product and brief without feeding descriptions of older designs back to the generator. Optional settings include editable layers, reference-ad analysis and two or three variations with the cost shown before generation.
- Model-only images, including older saved items, fit the selected canvas without clipping. Preview and download share proportional fitting with edge extension. A separately confirmed AI revision can recompose the artwork. Existing manual crops remain until reset.
- Added original snapshots and version comparison in My ads. Reference-ad analysis can also supply inspiration for product video and UGC planning. No new video render or speech provider.
- 33 local tests passed, including nine aspect-ratio combinations and the export drawing path. Mocked checks cover reference analysis, chat, review, direct edits, default single generation and variation grouping. Batch diversity and video results remain unverified.

## 31 December 2026 · Model-only creative tools (merged #45 at 3c9e653)

- Explore a different direction analyzes up to four recent finished model-only images in this account on request. The advertiser can edit or clear the pattern notes. Previous product images are excluded from the new image call.
- Copy preferences expose audience, objective and language. The image model considers buyer motivation and the supplied facts while composing the complete ad.
- Check product, logo and claims compares a rendered snapshot with available source images and facts. Feedback is advisory. It never rejects an ad or triggers a paid image.
- Discuss changes supports follow-ups within an editor session. Review and chat each use a concept round. Users can also write a change directly. Generate a copy uses one image credit and sends the original references and current artwork together. The original project remains available.
- No prescribed layouts, hook lists, forced positioning, automatic reviews or creative retries in this path. Editable ads keep their existing workflow.
- Verification included 31 passing tests in the local harness plus mocked composer and route checks for reference ordering, missing artwork before spend, feedback, conversation and single-call revisions. Local type checking was incomplete due to missing dependencies. New Gateway feedback and revision calls still need live validation.

### Production compact retry

One authorized retry of the original Powder Play Translucent Compact model-only ad succeeded on the existing production build after #44. My ads saved the result and the untouched feed export was 1080 × 1350. The regenerated mark differs from the supplied logo. “Find Your Shade Today” conflicts with “One translucent shade”. Use these issues to evaluate the advisory review after deployment.

## 31 December 2026 · Model-only production test

Five SUGAR product links used the same “Generate an Instagram ad” prompt, uploaded SUGAR logo, blending enabled and 4:5 feed format. Powder Play Translucent Compact failed to save before #44. After the fix, Studio saved and exported four untouched 1080 × 1350 PNGs from My ads. No additional submissions.

Mascara had the clearest hierarchy. Foundation included an unverified Sandy shade. Lipstick repeated benefits and added absolute wear claims. Setting spray showed the product in use but replaced the supplied mark with SUGAR POP and added ingredient details needing verification. Three compositions put the headline on the left, and all four used small benefit icons. Review against the source listing and original artwork before publication. Consider optional discrepancy reporting while keeping composition entirely model-led.

## 31 December 2026 · Save original model output (merged)

PR #44 merged at [4932855](https://github.com/Aashish3071/credstacks/commit/493285514966e0d3277cd4a78e249d20289d12f8). The first live compact submission produced an image but failed to save. Studio forwarded a generic binary content type to image storage. The route now streams JPEG or PNG with its corresponding MIME type. The mocked direct route assertion and 29 tests passed. Count the failed save toward the submission cap.

## 31 December 2026 · Model-only static ads (merged)

PR #43 merged to main at [3a7119e](https://github.com/Aashish3071/credstacks/commit/3a7119e20b3f424f98ea1690d1a0b669e204f1c0). A mocked end-to-end route test caught and verified the logo forwarding fix. Five first-pass live tests used Model-only.

Optional Model-only sends the advertiser brief, available product photo and separate original logo to the configured image model through Vercel AI Gateway. It requests the selected aspect ratio in a single image call. No concept round, automatic rerolls, lettering overlay, placement rules or post-generation rejection. Missing references fail before spending. Account checks and refunds remain in place.

The finished text and mark are pixels. Check copy, claims, spelling, shade, labels and logo fidelity manually before publishing. The editable workflow remains available. Local checks covered 29 tests plus mocked composer and route flows.

## 31 December 2026 · Static ad art direction and quality review (merged)

PR #42 merged to main at [0d1fa9e](https://github.com/Aashish3071/credstacks/commit/0d1fa9e779a7e1382b228ec3dcc690f92ce66213) after the Vercel preview passed. The production test uses five products with the same prompt “Generate an Instagram ad” and one submission each.

Goal — Each brief should lead to an original purchase idea, with the actual product, logo and editable copy composed together. No prior ad is a template.

- P0 — Compare reference shade, packaging geometry and brand marks alongside transcribed labels. Reject uncertain checks. Fit the protected union of product and faces while extending the photographic edges when an overlay cannot fit. Test visible logo pixels at alternative sites, including grouping with the headline. Use a contrasting backing when needed and keep the original mark intact.
- P0 — Screen generated concepts and revisions for common unsupported numbers, offers and absolute promises against supplied product facts. This English-language screen cannot substantiate claims independently. Manual edits remain possible.
- P1 — Penalise stock hooks, repeated sentence patterns, duplicated support lines and near-identical scene descriptions. Coordinate type scale, wrapping, negative space and brand colours with each composition. Automatic local review renders the selected design before saving. The optional Review finished ad action sends the photo, rendered composition and available reference to Vercel AI Gateway for one concept round. Wording-only suggestions can retain the existing layout and manual adjustments. Visual changes still require confirmation.
- Checks — 28 local tests passed. Mocked planning, image refund, composer, review image ordering and unsupported revision rejection passed. Chromium editor checks at 390 and 1366 px covered Words, Look, undo, placement review, logo upload, blend and removal. Six synthetic renders covered pale and dark backgrounds in 4:5, 1:1 and 9:16. No paid generation.
- Remaining — Review fresh repeated briefs on real products, including reflective packs, fine labels, different wordmarks, and mixed-language copy. Inspect edge extensions and compare mobile readability. Automated checks cannot guarantee uniqueness, exact identity or purchases. Measure conversion with controlled campaign tests.

## 31 December 2026 · Creative diversity (merged)

PR #41 merged into main at [6637e87](https://github.com/Aashish3071/credstacks/commit/6637e87badb409f466b0fcc7701e293cf0f09031). Vercel reported a successful production deployment.

PR #40 merged to main at [61ebc90](https://github.com/Aashish3071/credstacks/commit/61ebc90a07e45ec327d04effb2382ab130737ace) following a successful Vercel preview.

- Static Auto and suggested ideas ask for different creative treatments, camera angles and product presentations. Recent ads for the product inform both the Gateway brief and local ranking. Older descriptions supply best-effort cues.
- Suggested concepts show their direction. Manual scene changes clear stale camera and presentation tags. The existing planning request carries the extra context, with no additional model requests.
- 23 tests passed plus simulated API and composer checks. Live Studio test completed with five one-credit submissions. All five exported unedited 1080 × 1350 PNGs. No retries.

### SUGAR Matte As Hell Crayon Lipstick, shade 16

- Four runs used [the same listing](https://www.sugarcosmetics.com/products/matte-as-hell-crayon-lipstick-16-claire-underwood), “Generate an ad for Instagram ads.” and the saved white SUGAR logo with blending enabled. The default accent was #222222.
- Weatherproof Defiance had a low-contrast white logo. It and Heat Defiance left large margins around reduced photos. Zero Crack Swatch used the frame best but overstated chip resistance. Sculpted Editorial showed application clearly with a hard inset edge.
- The fifth run used only “Generate an Instagram ad for SUGAR Matte As Hell Crayon Lipstick, shade 16 Claire Underwood.” Executive Edge produced a full-frame portrait, but the orange-red colour and gold packaging type differed from the linked examples.
- Next check logo contrast against final pixels, preserve photo scale, flag unsupported absolute claims and distinguish prompt-only concepts from product-verified renders.

## 31 December 2026 · Compact Studio, logos, product protection and AI refinement

- Reduced dashboard type, composer height and card sizes. My ads uses two columns on phones and keeps the complete design visible. Tested CSS fixtures from 320 to 1920 px and editor interactions at 390 and 1366 px with mocked storage and media.
- Static creation and the editor support PNG, JPEG and WebP logos, reuse, removal and optional colour blending. A logo stays an editable layer. The selected accent guides new image lighting and CTA colours. Video logos use the editor’s existing end card. No additional generation tests or credits used.
- Added logo placement and accent coverage for all three aspect ratios (22 tests total).

Ran three live Auto feed generations with [SUGAR Ace of Face Foundation Stick](https://www.sugarcosmetics.com/products/ace-of-face-foundation-stick) and the same prompt each time, “Generate an ad for Instagram ads.” Used three image credits and associated Gateway checks. All three projects survived reload and exported unedited at 1080 × 1350. The first layout covered the label, the second kept the pack clear, and the third obscured the brush. The hooks and type changed more than the photography.

- The existing static reference check now requests product, accessory and face bounds. Auto review tests placement against the crop and editable layers, with an uncropped photo and separate copy area when needed. Manual edits can trigger a warning. The editor has a protection toggle.
- Refine with AI uses a Gateway concept round to propose edits. Copy and layout previews reuse the photo. A new visual needs explicit confirmation for one image credit. Revisions save separately.
- 21 local tests passed, plus mocked API and composer checks. No paid refinement run. The live exports above predate these changes. Next verify actual region detection, label visibility, brush clearance and refinement previews on mobile and desktop before release.

## 30 December 2026 · Visual review for static ads ([PR #39 merged](https://github.com/Aashish3071/credstacks/commit/2952bcd939410a6f06d9f4cca30e1613010905c9))

- Auto ranks three directions in one Gateway planning request. It uses up to six recent examples for the product, penalizes repeated hook openings and similar scenes, and rotates type and placement. Explicit copy, manual controls and image-only requests have separate paths. This is bounded variety, not an unlimited uniqueness guarantee.
- Before saving an Auto image, the browser samples the selected crop, tests text contrast, background variation, placement and size, and adds backing where needed. Look can repeat the review after edits. No new image or vision call is required for review. An unavailable canvas leaves the original design editable.
- Fixed invisible CTA text when Main and Words match. Checked 16 focused offline tests plus simulated composer and API cases. Vercel fixture QA reproduced the white-on-white case with 1999, 2500, Tell them and Shop Now. Both downloaded PNGs had legible buttons. Tested Poster, Elegant, undo, colour correction and returning to Words. Checked Bold, review and the Look tab at 320 and 390 CSS pixels in embedded previews. The fixture is separate from this PR.
- Still to verify with fresh paid images: short-brief variety and label clearance on real products. Pixel contrast is not semantic product detection. Review each crop after resizing or manual changes. The preview build passed before merge. No generation credits spent during development or merge.
- Next validation once funded: run the same short Instagram brief three times on the SUGAR listing. Compare untouched exports for hook, composition, typography, product clearance and CTA contrast across feed, square and story. Record manual fixes, elapsed time and cost per usable ad.

## 30 December 2026 · Production SUGAR test

- Verified the new planner on production. Imported https://www.sugarcosmetics.com/products/ace-of-face-foundation-stick with a photo, name and facts. Exact previous shade URL unavailable. Submitted three single-credit generations on an unlimited account. All three saved, survived reload and downloaded as 1080 × 1350 PNGs. Gateway cost unmeasured.
- Short Instagram prompt produced a foundation swipe and brush visual. Directed prompts produced a cheek application portrait and a red handbag still life. SUGAR lettering was readable. All three used top-left type and two used similar full coverage hooks.
- The swipe rendered white type over cream. The handbag rendered black type despite an explicit white request. Preserved original downloads and corrected both in Look → Words without regenerating. Prioritize checking actual rendered contrast, respecting text colour and varying type placement and hooks before publishing automatically.

## 30 December 2026 · Static ad art direction (PR #38)

- Traced the SUGAR foundation example to direct Generate bypassing concept planning. Imported names became headlines above a fixed button and bottom fade.
- Auto now spends one concept round on Vercel AI Gateway before image generation. The planner designs for the placement, product and crop, with a hook, optional supporting line and editable type. Manual settings, selected ideas and text-free prompts skip automatic planning. Existing saved designs keep their fades.
- 12 offline tests passed. Mocked SUGAR composer and API checks covered one concept, rejected empty results, manual overrides, no text and no CTA. No paid generations. 

## 30 December 2026 · P0 launch work ([PR #37](https://github.com/Aashish3071/credstacks/pull/37))

- Tested one production prompt-only ATTITUDE static. My ads saved it, reload restored it and the browser downloaded the 4:5 file. Main label legible. Small packaging claims unverified and Studio added an unwanted button. Added prompt-only packaging guidance and suppression of overlays when requested.
- Added Amazon URL cleanup and primary listing fields, multiple image candidates, manual recovery for unreadable listings and 300-character product facts. Third-party sites can still block imports.
- Check the label at three points during presenter and demo shots, hands, identity and interaction. Verify timed words against the approved script. Reject premature audio endings and verify exported duration and audio track. Preserve the approved shot if a replacement fails and show saved-shot progress.
- 38 offline tests and mocked composer/API checks passed. Tests used a stub for the unavailable native sharp dependency in the metadata suite. No paid speech, video, transcription or vision calls. All live AI routing remains on Vercel AI Gateway.
- The official ATTITUDE product URL imported a photo, generic Body Cream title and description on production. The exact scent was not confirmed. PR #37 reads explicitly matched variant data and prompts for review. On the disconnected preview, failed-link recovery retained the prompt and Custom selection. The no-overlay case passed a simulated composer run.
- Simulated Gateway and storage responses through the shot engine. The 30-second UGC plan reached ready at 15 simulated credits. An 18-second product result used a 15-second plan plus speech allowance at 9 simulated credits. A three-hand reshoot and a truncated transcript each restored the original with a credit reversal. Existing media reads retry once, without resubmitting generation. These checks did not render real provider video or test an actual database.
- Before launch, check a real reference-backed product and UGC render, provider costs, mobile playback and shot recovery. No paid video tests authorized.

## 30 December 2026 · [PR #36 merged](https://github.com/Aashish3071/credstacks/commit/814bc3442bb3b90279bbcfa3ca9c994036032ff2)

Vercel reported a successful production build. Studio now uses one AI composer. The old Brand and free editor navigation described in the historical entries below has been retired. The first live Amazon import failed before merge. Label verification on talking shots, short audio, and recovery need follow-up. A production render and mobile playback have not been verified.

## 30 December 2026 · UGC creative direction and review (PR #36)

- Added Auto and Custom paths from the brief through three concepts, creator, storyboard, scene editing and cost review. Users can switch paths or override individual decisions. Reuse an existing creator, pick Maya, Zoe or Daniel, or describe a fictional adult. Device speech previews are approximate.
- Rank UGC concepts against up to ten recent selected storyboards for the same account and product name or image. Reuse style is optional. Direction now supports three to five spoken scenes, adjustable scene order and per-scene camera, action, setting, lighting and pacing. Preserve 27 seconds plus a three-second end card. Caption, music and CTA edits reach rendering.
- Visual concept sheets and optional shot previews use the image provider and private account storage. Planning limits apply. There is provider cost even though planning deducts zero Studio credits. Review stills are illustrative. Recheck identity, labels, hands, voice and exports on a live render before the January 5 launch.
- Ten focused tests and mocked composer/API checks passed without paid calls. Checked the Vercel preview with a temporary ATTITUDE fixture. At 320px, selected Zoe, changed the demo script and angle and reached the 15-credit review. Auto reached review at 390px. The fixture used mock persistence and disabled generation. Removed the test pages after checking. No production merge or billing changes.

## 29 December 2026 · Unified Studio ([PR #36](https://github.com/Aashish3071/credstacks/pull/36), merged)

- Replaced the format landing page and Brand navigation with one prompt, image and product link composer. Studio and My ads share a header with plan balance and account access. Saved work and existing assets remain intact.
- Added inline link review, drop and clipboard uploads, static output ratios, optional copy controls, and direct video storyboard planning. Review concepts and render estimates before filming. Recent ads include resumable storyboards. Empty accounts get example prompts from the approved design.
- Seven focused tests passed, including URL detection and aspect ratio handling. Mocked API checks covered planning, missing photos, charging and refund handling. No paid generation. Live creative quality, billing and exports remain unverified.
- Vercel preview checked on desktop and at 320, 390 and 560 CSS pixels. Exercised format changes, square output selection, sample prompts, copy settings, My ads, video input validation and link recovery. The preview lacked connected account services for the ATTITUDE listing. Removing the failed URL retained the brief. An authenticated test is still needed for successful import, rendering, saving and downloading.

## 29 December 2026 · Static creative redesign (merged in PR #36)

- Reproduced the default template path on production with ATTITUDE. Returning to Static reset the scene while keeping the product name.
- Removed the free template editor, blank designs and photo animation shortcut. The old test URL redirects to AI creation. Existing saved projects remain editable. Static ads accept a product link, a photo or a prompt independently. Direct prompts and three optional AI concepts use audience, objective, product facts, language and visual direction. Concepts are text previews. One selected render costs one Studio credit. Concept planning uses a separate rate limit and incurs provider cost.
- Editable copy, typography, alignment, scale, shade and branding travel with the design. The source photo is passed to generation and existing label review. Missing references stop the request. Model review cannot guarantee identical packaging.
- Five zero-spend tests passed for input modes, concept parsing, prompt construction, simulated product review and overlay placement across export ratios. Initial preview checks confirmed AI mode and retention of the ATTITUDE brief, typeface and placement on returning from Home. Pending live verification of model outputs, account metering, mobile UI and export quality. No billing changes.

## Current position

Studio can create, edit, save and export ads. **Creative quality is the main launch blocker.** The latest campaign played successfully, but the UGC ad showed a third hand. We have yet to demonstrate that a customer can get consistently usable ads from a product URL without manual production work.

### Historical baseline through PR #27

- The website explains the ad formats and shows examples in the 3D phone. Studio has its own home, mobile navigation, a creative editor, My ads, Brand kit and resumable projects.
- Users can import a product URL or photo, review extracted information, choose a creative direction and edit copy and layouts for feed, Stories and square placements.
- The generation workflow includes fal.ai and OpenRouter integration, storyboard planning, credit estimates, shot retries and checks on generated packaging. Free testing accepts imported footage and timed captions.
- [PR #27](https://github.com/Aashish3071/credstacks/commit/732a3e7cf03faa97c64b43137c09b6d8115f6c49) added category-aware directions, portrait keyframe requests, photo sequences and audio improvements. The [production deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/4LeeKsTdS4j5PbNpgMhmWxGD2GJS) succeeded. The 31 automated tests passed before release.

### Live ATTITUDE test and current roadblocks

The 26 December test used ATTITUDE Super Leaves Body Cream, Pear & Amber. Studio showed zero AI image and clip credits. Fresh media came from fal Agent’s separate daily allowance. We prepared the clips, music and caption timing externally and used live Studio for assembly and export. No Creatify footage was used. **Provider spend was $0.** This run did not establish the cost, reliability or quality of the automated API workflow.

| Output | What worked | What blocks launch |
|---|---|---|
| 5 static ads | Three product-photo designs and two contextual Stories exported. | The standard designs repeat the same pack shot. Some crops and text compete with the label. Changing layout alone gives advertisers little to test. |
| 2 product videos | Both six-second vertical photo sequences exported. | They look like animated slides. A product commercial needs real interaction, purposeful camera movement and sound tied to the action. |
| 1 UGC ad | The 1080 × 1920 WebM played to 30.02 seconds with speech, music and captions. An MP4 copy was made separately. | **Reject for publication.** At roughly 19–25 seconds, two hands rub in cream while a third holds the tube. The fault is visible in the original H3 Max take. The review missed it before delivery. |

The free import path demonstrated editing and playback. It did not exercise the paid pipeline’s automated review. Treat the three-hand clip as a regression case. A successful export alone cannot establish that an ad is suitable for a campaign.

## Final goal

A business owner or performance marketer can supply a product URL or photo, confirm product facts and brand assets, compare genuinely different concepts and see the expected cost before generation. Credstacks then produces editable static ads, multi-shot product commercials and 30-second vertical creator demonstrations ready for Meta, Instagram and TikTok. The product stays focused on advertising.

The business goal is repeat revenue from creatives customers can confidently run. Measure how many ads customers accept without external repair, what each accepted ad costs including retries, and whether customers return to create another campaign.

## Proposed next work and launch criteria

1. **Creative intelligence and quality assurance together (Phases 1 and 5).** Give each concept a distinct audience motivation, hook, visual treatment and verified reason to buy. Check proposed concepts for repetition. Inspect rendered shots for anatomy, product position, label accuracy, identity, speech, lip sync and continuity. Flag uncertainty for review. A test must catch the ATTITUDE defect, identify the affected shot and preserve the approved shots. Retry only within the approved budget.
2. **Static production (Phase 2).** Preserve the original package, generate contextual surroundings and realistic shadows, and place editable typography outside the product. Compare lifestyle, demonstration and editorial concepts side by side. Only use verified ingredients and claims.
3. **Product commercials (Phase 3).** Keep photo animation as a separate option. Demonstrate a 15-second commercial with a reveal, a real use sequence, coordinated sound and a legible end card.
4. **UGC production (Phase 4).** Track each hand and the tube across cuts. Show the presenter setting down the tube before using both hands. Keep one identity and voice, time shots to narration and verify captions against the final audio.
5. **Production readiness (Phase 6).** Run the complete URL-to-export workflow across multiple products and devices without outside editing. Measure rejection rates, retry costs, latency and cost per accepted ad. Test recovery and have advertisers assess launch readiness in a beta. Keep testing free-only unless a spend limit is explicitly approved. Billing remains deferred.

## Google Tag Manager · 29 December 2026 (pushed straight to main)

Added container `GTM-TLFXLHW8` to every page except `/reset`, whose address holds the password reset token, and said so on the privacy page. What the container itself sends is set in Google Tag Manager.

Commit `1c5b81c`, no PR. 51 offline tests, the type check and a production build pass. A local browser run requested the container on `/`, `/privacy`, `/login` and `/studio`, and not on `/reset`. Vercel deployment `dpl_21Pa5B85ZddxZDdX9j5PJEYPYcAF` succeeded. Unverified: that tags fire in Google Tag Manager preview on the live site.

## PR #29 release (includes PR #28) · 27 December 2026

- **Pull requests:** [#29](https://github.com/Aashish3071/credstacks/pull/29) and [#28](https://github.com/Aashish3071/credstacks/pull/28), merged together as `ee90e4a`. The three 27 December entries describe the changes.
- **Tested:** 44 offline tests, the type check and a production build pass. The test workflow passed on main.
- **Deployed:** Vercel deployment `dpl_DANAb2dgUdMZ7N7bNvKnHSYUBanq` is Ready and holds credstacks.com and www.credstacks.com. `/login` and `/studio` return 200 on it. Nobody signed in during this check.
- **Outstanding:** no AI was called, so the look of real videos, the hand count and plain-product checks are unverified with live providers.

## Removing unused parts · 27 December 2026

First step of the backend simplification. Removed the FreeModel service (its key is not set in production), the internal design lab page, the waiting-list endpoint, the clean-up endpoint for old customer AI keys and the offline presenter benchmark. Waiting-list emails stay in the database. No AI calls, provider spend $0.

## Shots follow the approved plan · 27 December 2026

Storyboards now plan a camera angle and a light source for every shot, and scripts are asked for in everyday speech. The approved action, setting, camera and light go into every first-frame and video prompt. Before this, UGC presenter and in-hand shots used fixed instructions, and creams always used one bathroom scene. No AI label is drawn on ads, by the owner's decision. Checked offline only. How real the results look is untested. Provider spend $0.

## Earlier implementation and test records

The entries below preserve the evidence available at each milestone. The status and proposed order above supersede older priorities.

## Development history

| Area | Work completed | Status |
|---|---|---|
| Public website | Redesigned around the Credstacks identity; homepage, pricing, how-it-works and examples; retained the 3D hero phone driven by the ad renderer. | Present in repository |
| Studio foundation | Account-based workspace, ad library, editable designs, reusable brand assets, responsive sizes (4:5, 9:16, 1:1), and browser-side export. | Present in repository |
| Provider integration | Server-owned fal.ai and OpenRouter credentials, capability-aware model selection, image comparison and fallback/correction rules, production credential preflight. No keys stored in source. | Implemented; actual per-ad costs and routing quality still need ongoing measurement |
| Brand library | Product, avatar, voice and website setup workflow; private account storage. | PR #19 |
| Conversational Studio | Product-page reading, three generated ad concepts, selected storyboard, upfront clip-credit estimates, project history, generation and resume of interrupted renders. | PR #20 merged to main (d7402185226f310795cb43ba8d49966353042546) |
| Free testing | New local-only Studio workspace for static, product-video, and creator-led UGC ad tests without provider API calls or clip-credit deductions. Import original product image and externally generated clips; resume from browser-local drafts. | Merged in PR #21; production verification pending |
| Ads-only planning | Explicit UGC and product-video modes in conversational Studio; UGC concepts require a talking presenter, while product video excludes that presenter. Existing static/motion editor retained. Advertising-only planner instructions. | Merged in PR #21 |

## Current architecture

- Next.js and React on Vercel; Better Auth and Neon/PostgreSQL for user accounts, project records, background jobs and allowances; Vercel Blob for private cloud assets.
- fal.ai for the existing paid image/video/presenter/speech pipeline; OpenRouter for AI planning and vision. The app uses its own server-managed credentials; model routing is capability-based, not a guaranteed real-time cheapest-price optimizer.
- Shared design document and drawing engine for editable ad copy, captions, aspect ratios and product end card.
- Paid storyboard generation uses three to five shots, saves completed shots and can resume failed shots. Credit estimates are in internal clip credits rather than a guaranteed provider-dollar quote.
- Free testing is deliberately separate from paid generation. Browser-local IndexedDB stores account-keyed drafts and media. Local test directions are templates, not live AI-generated storyboard concepts.

## Earlier customer/product test

The reference product was ATTITUDE Super Leaves body cream, Pear & Amber. A separate zero-provider-spend experiment generated footage using fal Agent's available free allowance. No Creatify footage was used in that experiment. The imported-clip workflow assembled a 30-second ad with original product imagery for the end card.

Earlier issues included inconsistent generated packaging text, interruptions in speech/audio, and MP4 compatibility. The new local export path:

- Uses original product photo on the end card and renders ad text using the shared editor, rather than asking the video model to draw text.
- Requires a decodable audio track for each UGC presenter clip; previews let the operator review actual speech and packaging before assembly.
- Mixes native imported audio into a common stereo 48 kHz timeline to avoid silently dropping clips with differing channel layouts.
- Prefers H.264/AAC MP4 for compatibility, with a correctly labeled VP9/Opus WebM fallback when AAC encoding is unavailable.
- Produces three nine-second shots plus a three-second end card.

### Evidence for this branch

- Local unit test for free-test estimates, three distinct test drafts, ad-specific prompts and static/video/UGC selection: passed.
- Shared media module and free-test client bundle: compiled with esbuild using the installed renderer dependencies.
- Browser assembly test using existing test footage and its existing voice assets (no new provider requests): passed.
- ffprobe verified a 1080 × 1920 VP9/Opus file with stereo 48 kHz audio, 30.02 seconds including container audio padding. Sampled audio in all three shots was non-silent; the end card was intentionally silent.
- No paid model generation, purchased provider credits, or changes to account allowances for this branch. Production provider workflow, H.264/AAC browser fallback, full signed-in UI and IndexedDB resume still require deployment-preview QA.

## Free testing: operating instructions

1. Sign in and choose **Free testing** in Studio (or open /studio/free-test).
2. Choose Static, Video or UGC. Add the original product photo, verified details and CTA.
3. Static: build/export locally. Video/UGC: select an ad direction, then copy the shot prompts into fal Agent separately. Check the external free allowance before generating; a card on file does not authorize additional charges.
4. Import three supported clips of at least nine seconds each. For UGC, each must have decodable audio. Review clips for actual speech, product/label accuracy, and visual consistency.
5. Assemble and preview the ad, then download. Drafts stay in that browser; the mode does not sync to My ads. Clear the local draft on a shared computer.
6. If fal Agent's allowance is exhausted, stop and resume later. Credstacks does not programmatically access or transfer Agent daily credits, and does not promise any external generation will be free.

## Earlier backlog

1. **Verify the complete production Studio workflow** — run the deployed app on a reference product with an explicitly authorized spend cap or valid provider API credits, record model-level actual bills, retry charges and generation times. A fal Agent test is not an end-to-end paid API test.
2. **UGC fidelity** — preserve presenter identity, accurate product packaging and label throughout every shot, detect absent or incorrect speech, validate duration and claims, improve original-photo compositing on product close-ups and label repair. Avoid fictional customer testimonials.
3. **Free-mode polish** — check desktop/mobile rendering, local draft restore, static PNG export and MP4/WebM playback on multiple browsers. Consider explicit export/save into My ads only after user approval; never silently turn a local test into a paid render.
4. **Cost controls** — dollar estimates with model- and retry-specific costs, actual provider-usage accounting, quality thresholds, spend ceilings and a shot-level preview/retry workflow. Keep completed shots after interruptions.
5. **Ad workflows only** — expand the formats and creative strategies useful for advertising (offer, demo, explainer, creator showcase, carousel and variations) without introducing standalone fictional or cinematic film generation.
6. **Production readiness** — verify plan/allowance management, account isolation, error recovery, accessibility, mobile UX, and export compatibility before broader release.

## Release notes

PR #21 was merged into main (`e6ecbc9b7a3c`). Production verification is pending. Keep this log updated after subsequent releases and distinguish observed results from estimates or plans.


### Legacy PR #5 reconciliation

The older redesign was superseded by the current website and conversational Studio. Its PRD and BRD are already on main with matching content. Resolve the stale branch against current main, preserving the 3D hero, authentication, brand library, ad editor, and free-testing workflow rather than reintroducing the earlier layouts, brief-only presenter flow, or unused sample art.

### Legacy PR #11 reconciliation

Restore the standalone how-it-works route and four industry advertising pages, using current sample assets and website styling. Add sitemap entries, canonical metadata, organization structured data, and links from existing pages; keep the existing 3D hero, compact pricing design, creative guides, Studio and provider routing. Avoid replacing current pages with older repetitive marketing sections. Preview build and production QA pending.

## 30-second URL-to-UGC implementation — 25 December 2026

- In conversational Studio, send a public HTTPS product listing in UGC mode. The importer reads Product JSON-LD and social metadata, validates redirects and downloads a bounded raster image. Blocked pages and missing images need manual input. The listing description stays available for review during manual import. Only the name, user-provided detail and photo go into product planning.
- Sending the URL uses the configured planning API. Review three concepts, verify that the image is the right variant and approve four clip credits before starting video generation. The separate free-test page still uses local media.
- Each concept has four narrated shots. Speech timing sets the cuts within 27 seconds, with three seconds for the end card. A shared presenter portrait animates against each spoken line. The original photo is composited separately, so the presenter does not physically handle the product. This preserves existing lettering but cannot repair a blurry or incorrect source.
- Studio retains presenter disclosure in the project and export UI. The renderer no longer adds a visible AI badge. Check publishing disclosures and any marks in supplied footage before posting.
- Voice preparation failures stop the job and release blocked clip reservations. Reopening a completed project assembles the download in the browser. Keep the tab open during encoding. The final file is local, while shots and narration stay in the account.
- Zero-spend QA used fixture planning, a local PostgreSQL-compatible database with simulated providers, and Chromium playback with test patterns, a sample product label and tones. Tested a failed voice job, four-credit refund, resume and completion. The WebM measured 30.02 seconds at 1080 × 1920 with stereo Opus. Live presenter quality, real speech, product-page coverage and paid provider costs remain unverified.

## Merge history

### [PR #22](https://github.com/Aashish3071/credstacks/pull/22) · 25 December 2026

Merged to main in `a426e4987dc098dc93cc6278d8df0def5a6e775d`. The [Vercel deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/BqwyfwHaWcD2zDAMm7o2VVhqPcg7) reported success. Studio imports product photos, plans four narrated shots, assembles the 30-second ad and keeps presenter disclosure in the UI. Seven offline tests passed. See the export and recovery results above. Live presenter quality and actual cost remain unverified. The connected fal account reported an exhausted balance on 25 December. No paid generation was requested.

## P0–P2 implementation · 25 December 2026

- **P0** — The two middle shots now use an original product photo and a generated photo of the same presenter holding the product. The renderer moves the camera over stills. The vision check compares both references with the candidate, including label transcriptions, identity and grip. Uncertain results use the original image. A false pass is possible, so review before publishing. There is no moving product demonstration yet.
- **P1** — Two animated speaking shots frame the two narrated cutaways. Timestamp checks flag script mismatches when word data exists. The exporter blocks silent or interrupted narration and short presenter tracks. Voice preparation and rendering remain separate. Checks cannot establish pronunciation or lip sync.
- **P2** — New plans reserve three Studio credits. The original-photo shot is local. The remaining jobs use two speech avatars and one reference edit. Review each shot, edit narration before submitting, replace an individual visual for one credit, or download captioned and clean variants in 9:16, 4:5 and 1:1. A rejected held image still consumes its generation credit. The local override and output options never trigger new provider calls.
- **Cost audit** — Server logs record studio-usage events with model calls and request IDs when available. The render-cost script that read them was removed with fal.ai on 27 December. Include linked planning logs and retries. Missing logs, provider IDs, unavailable billing events or unlinked revisions mean knownUSD is only a subtotal. Keep billing credentials out of the browser. Routing uses capability rules, without a live price auction.
- **Offline QA** — Twelve regression tests, a local database simulation covering refund, retry, label rejection, successful replacement, stale requests and account isolation, and three Chromium exports using fixtures. Each WebM measured 30.02 seconds. Provider spend was $0. Live paid API behavior, lip sync, actual packaging fidelity and provider invoices remain unverified.
- **Merge discipline** — The work-log check looks for additions in this file. After each merge record its SHA, deployment status and outstanding checks here as specified in AGENTS.md.

### [PR #23](https://github.com/Aashish3071/credstacks/pull/23) · 25 December 2026

Merged as `80b834b5bc4ddcf5247df4106051b4f68cd08fe5`. [Vercel production](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/5VQqdyfL2NnwyWwEB3cJzBSBLVcU) succeeded. The held-product cutaway, narration checks, export variants and 12-test offline verification are described above. Live provider quality and cost remain open.

## Mobile Studio and UGC follow-up · 25 December 2026

- Studio has a single five-item mobile navigation row, labelled inputs, a full-width planning action, an accessible project dialog and inline narration edits.
- P0 adds opt-in product motion after still review. Unverified movement, identity or label samples fall back to the original photo. Set STUDIO_MOTION_DISABLED to disable. Extra calls can increase provider cost.
- P1 adds previous creator selection, distinct hook directions and speech checks for motion projects.
- P2 adds local end-card variants, configurable rolling per-account clip limits (now STUDIO_DAILY_CREDIT_LIMIT) and margin estimates in a script that has since been removed.
- 17 offline tests passed. Local database simulations with stub providers covered interrupted speech, label mismatch, retry, reuse and limits. Chromium layout checks covered 320–1440 px. No paid calls. Physical iPhone checks, live motion quality, invoice reconciliation, billing and production load testing remain open.

### [PR #24](https://github.com/Aashish3071/credstacks/pull/24) · 25 December 2026

Merged as `16b9000b309228280c11b827d73c0c257a5628a6`. [Production deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/9WX1MnTzXFfVQW6XqSQFNrQmv4PU) succeeded after preview and both PR checks passed. The mobile layout, motion review, creator reuse and export controls above are included. TypeScript and all 17 offline tests passed. Local Chromium with a simulated signed-in account showed no horizontal overflow at 320, 375, 402, 430, 768, 844, 1024 and 1440 px. The action cleared navigation after scrolling in landscape. Escape returned focus to Projects. Automated axe checks found no violations on the tested composer, dialog, product controls, library, brand and plan views. Physical Safari, assistive technology, paid provider fidelity, billing and actual cost still need verification. Provider spend was $0. Set STUDIO_MOTION_DISABLED=1 to disable motion. The optional rolling limit is off unless configured.

## 2026-12-25 — Hands-on UGC (branch validation)

- Studio quotes four clip credits for a presenter holding the pack, a label view, a product demonstration and a spoken close. The original product returns for the final three seconds. Shared references and visual checks guard identity, grip, application and label fidelity. Rejected shots can be retried individually. No billing changes.
- Free Testing accepts two 15-second presenter clips plus a six-second demonstration. The closing audio continues beneath the insert. Captions have reserved space and the imported demo ends on the presenter.
- Mobile Chromium at 402 × 740 restored a draft from saved ATTITUDE footage and played the 1080 × 1920 WebM through 30.02 seconds. No internal silence of one second or more. The last 1.91 seconds were quiet. Synthetic clips exercised all three aspect ratios. Mock provider and local database checks covered duplicate submission, application rejection, credit restoration and single-shot retry.
- Offline comparison only. The benchmark script used here was removed on 27 December. Include rejected attempts when comparing cost per usable second. No provider switch or live trials. Provider spend $0.
- Still to verify live generation quality, label stability between sampled frames, lip sync, actual retry cost and physical iPhone playback. Deployment pending.

### [PR #25](https://github.com/Aashish3071/credstacks/pull/25) · 26 December 2026

Merged to main as `d2772cf71640bc125360b61855547e070bbd24d5`. [Production deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/4zssQCNquG8Dh6fhBcK4djHxp4ia) succeeded. Studio now offers four-shot hands-on UGC and a free local demonstration cut with continuous narration. TypeScript and 23 offline tests passed. Simulated provider tests covered rejection and retry. Mobile Chromium exported saved footage at 30.02s. Fresh paid generation, label and voice quality, real costs and physical Safari remain unverified.

## 26 December 2026 · Studio workspace preview

Home and the signed-in logo keep users in Studio. Choose a static ad, product video or UGC brief and resume recent work. My ads adds sorting and direct actions. Brand kit separates products, avatars, voices and identity. Static ads can import a listing, preview three layouts and pass the selected variation to the editor. Video briefs support audience guidance and require a separate planning action after URL import. Updated the homepage, plan guidance, image directions and script prompts. Preserved the phone showcase and billing.

27 offline tests passed including graph references, ambiguous variants, social image fallback and brand casing. Local Chromium covered photo upload, layout choice, editing, My ads and reopening. Mock account checks across 320–1440px. No paid provider requests. Live imports across retailers, fresh provider quality and physical iOS remain unverified.

### [PR #26](https://github.com/Aashish3071/credstacks/pull/26) · 26 December 2026

Merged into main as `0c3e8b9087b97a457c99d684610e153b657b18e6`. [Production deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/GdAqJDDCLPeuq6wqQmMqbNnk2FxS) succeeded. Home now stays inside Studio. Users can choose an ad format, resume recent work, manage products in Brand kit and edit or download from My ads. Product imports pause for review before AI planning.

The preview and both GitHub checks passed. Before merge, 27 offline tests passed and local Chromium checks covered static creation, editing, reopening, brand reuse and simulated listing imports. Live retailer coverage, fresh generation quality and physical iPhone playback remain unverified.

## PR #27 — Creative production release — 26 Dec 2026

- Differentiate pack and storyboard directions by buyer motivation. Keep ingredient styling opt-in via explicit product facts. Compare visible package text against the reference before accepting generated pack images.
- Add an editable three-part photo video, shot-specific product camera directions, short cut transitions and voice-aware music levels. Request portrait fal keyframes for vertical video.
- Fit the entire presenter take and support SRT timing across cuts in Free testing. Tested with existing ATTITUDE footage at 402 CSS pixels, exported a 30-second portrait WebM with audio. The square source uses a softened background.
- At preview, zero paid provider calls. Fresh image fidelity, hand motion, native presenter framing and generated audio still need live validation. No billing changes.
- Release checks passed on preview (31 tests, static editing and resume, six-second photo sequence, imported presenter playback). Live validation is separate from these preview results.

## Review fixes · 27 December 2026 (PR #28, released with PR #29)

- **No AI label on ads.** The owner decided on 27 December that creatives carry no "AI-generated" label, replacing the 23 December decision. The code already works this way since PR #22, so only the README changed. The reminder to check disclosure settings stays in the studio.
- **Extra hands.** The checks on UGC presenter pictures and clips now need a count of visible hands. More than two, or no count, fails the shot. Generated images and first frames are also rejected when someone has an extra hand. Prompts ask for one person, two hands, and the product standing on a surface when both are busy. The 26 December ATTITUDE defect is a regression test on the checker's answer, not on the footage.
- **Plain products.** Hands-on UGC no longer needs printed text. A plain product passes only when the checker reports no print on the original and none in the new media. Unreadable print still fails.
- **Free testing** doesn't check imported clips, so it now asks the person to confirm they watched them before export. Changing a clip clears the tick.
- **Tests.** Fixed two outdated tests that failed on main (PR #27 recorded 31 passes, but the folder held 40 tests, 2 failing). `npm test` runs them all, and a GitHub workflow runs it with the type check on every pull request.
- **Checked.** 43 offline tests, the type check and a production build pass. In Chromium at 402 px, Free testing assembled a 30.02-second WebM from test patterns.
- **Outstanding.** No AI was called and provider spend was $0. How reliably the vision model counts hands or recognises a plain product is unverified. Clips in product videos made outside UGC mode still get no automatic review after filming, only on their first frame.

## Support email · 28 December 2026 (live)

Pull request 34 (https://github.com/Aashish3071/credstacks/pull/34), merged as b8895241d34c6c3f8b295554fbe7df9601b0624e. Type check, 51 of 51 tests, production build and pull request checks passed; the production deployment is ready. Outstanding: a test message to the support mailbox, and the owner's image test in the live studio.

support@credstacks.com replaces info@credstacks.com wherever customers see it: the footer of every public page, privacy, business details for search engines, and the reply address of account emails. It's also now on log in, sign up, pricing, the not-found page, and Plan and Account in the studio. The address lives in `lib/site.ts`. The domain's mail goes to Zoho. Whether the support mailbox receives mail hasn't been tested. The owner's own studio account now has no credit limit, through `STUDIO_TEAM_EMAILS` in production.

## One AI gateway, realistic UGC and credits · 28 December 2026

### [PR #31](https://github.com/Aashish3071/credstacks/pull/31)

Merged into main as `aff1fa83a4ae772b188c04a2a1a836a303a3d5fe` on the owner's request. [Production deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/2A1obFajNvsDZsuBahwiGYWgBV7d) succeeded and ran migration `0006_credits.sql`. The build signed in to AI Gateway without a key and reported a balance under $10, so videos are refused until it is topped up. The live pricing page shows the new plans, and no runtime errors were logged just after release. Before merge, the type check, all 51 offline tests, a production build and the pull request checks passed. No ad has been made on the live site yet. `FAL_KEY` and `OPENROUTER_API_KEY` in Vercel are no longer used.


- **Vercel AI Gateway only.** fal.ai and OpenRouter are gone, and Veo isn't used, both by the owner's decision. HeyGen films presenters, MiniMax H3 Max films products, Muse Image 2.0 draws, Gemini plans and checks, and ElevenLabs makes voice and music. Jobs still running on fal.ai at release fail safely and are refunded.
- **UGC from the owner's playbook.** 30 seconds in four shots: a hook, the product in hand, a demonstration and a close. Prompts ask for a phone in a real room, plain skin, busy hands and everyday speech. One presenter, one reference sheet and one checked in-hand picture keep the person and product the same. Every UGC clip is checked for hands, label, identity and speech. Made-up customer reviews stay blocked.
- **Product videos** last 15 to 30 seconds and have no presenter.
- **Credits.** 1 credit is 1 image. A product video is 9 credits for 15 seconds and 18 for 30, and a 30-second UGC video is 15. Starter (₹399) has 10 a month for image ads and product videos, without UGC. Growth (₹999) has 30, Pro (₹2,499) 76 and Agency (₹5,999) 185. The pricing and plan pages say what that buys and list recharge packs. Each video shows its price before filming, and each failed shot is refunded. Costs and margins are in `docs/pricing.md`, and now include the card's currency markup, storage and free storyboards. Storyboards are capped, because an account without credits could ask for 30 rounds a day at our cost. A busy AI service makes a job wait instead of failing. A simulation of 100 customers at once, with stand-in AI and one picture or video request in ten refused as busy, finished all 168 ads with the right credits.
- **Fixed on the way.** A product video whose voice step failed retried forever and never returned its credits. It now fails once, refunds everything and can be resumed.
- **Tested with stand-in AI answers only.** A local Postgres run covered no credits, a full UGC ad, replacing a shot, a failed shot, a failed presenter picture, a script that is too long, a failed voice, resuming, a product video and an image pack with a clip. Each ended with the right credits.
- **First image test, 28 December.** 11 pictures from text only, about $0.27 of the owner's gateway credit, on GPT Image 2.6, FLUX 3.1, Seedream 5.5 and Muse Image 2.0. Seedream prints "AI generated" on its pictures. The owner chose Muse, which sometimes adds small touches to labels. No customer photo was used, so keeping a real product accurate is untested.
- **Outstanding.** No finished ad was made with real AI, so video quality, lip sync, the match between the filmed and generated voices, real costs and the failure rate are unknown. Sign-in to the gateway without a key worked in the build but is untested in background work. Payments and monthly credits aren't built. Accounts don't have a plan yet, so the studio can't refuse UGC on the Starter plan until they do.

## Cinematic camera and light vocabulary · 2 January 2027 ([PR #60](https://github.com/Aashish3071/credstacks/pull/60), live)

- **Changed.** Storyboards, static concepts, ad variations, image packs and prompt assist choose from 90 camera and light techniques in `lib/studio/cinema.ts`. Each shot's picture and video prompt also says how to keep the named technique true. First frames never get camera moves. Normal static ads get a line about believable photography. The advertiser's direction comes first, and there is no fixed shot list.
- **Source.** Selected from the owner's copy of the "Cinematic Bible" by @DavoCreates. Our own wording, because this repository is public.
- **Checked.** Type check, a production build and 130 offline tests (6 new).
- **Outstanding.** No AI was called. Footage quality, and how often the motion check now rejects a clip, need a paid test the owner approves.

## One-tap edit styles in the video editor · 2 January 2027 ([PR #60](https://github.com/Aashish3071/credstacks/pull/60), live)

- **Changed.** The video editor has nine edit styles: Billboard, Layers, Ribbon, Neon, Velvet, Gold, Notes, Retro and Collage. One tap restyles the whole video around its words, in the live formats, with a colour to change. "Show on my clip" tries all nine on the selected scene. Undo and "No style" restore the original. Uploaded clips and finished product and UGC videos can use them.
- **How it works.** `lib/studio/edit-style.ts` splits captions into timed phrases, `cutout.ts` finds the speaker on the device, and `style-draw.ts` paints each frame. The model (MediaPipe multiclass selfie, Apache 2.0, 16 MB, served from our site and downloaded the first time it is needed) was chosen because it keeps a product in the speaker's hand. The smaller model cut it out. The owner asked for options like those on orionedits.com. Designs and code are our own.
- **Captions from speech.** Uploaded clips get timed captions from their speech through the existing transcription model (`/api/studio/words`). Free to customers, at most 60 a month for each account. Correcting a word keeps its timing.
- **Checked.** Type check, 136 offline tests (6 new) and a production build. In Chromium, at phone and desktop widths, uploads were styled, rendered with sound and an end card, and downloaded. Test people were AI stills in gentle motion, with computer speech. The transcription answer was simulated.
- **Outstanding.** Styles on AI-made product and UGC videos use the same path but were not run. No real footage of a moving, talking person, no real transcription call, and no physical phone or Safari. Without a graphics chip, 7 seconds of video took 64 seconds to render. The live timeline and the HyperFrames project don't show the style.

### [PR #60](https://github.com/Aashish3071/credstacks/pull/60) · merged 2 January 2027

Merged into main as `715a7d961c48918af558fe3f83a7a1a7c7e1e0be` on the owner's "Merge and go live". [Production deployment](https://vercel.com/aarav-sharmas-projects-e6441fbe/credstacks/Ev7FE7YDZdXwdY3KSjjMXotHxP8D) succeeded. On www.credstacks.com, the style tiles, the cut-out model and its runtime load, and `/api/studio/words` refuses requests that aren't logged in. Before merge, all pull request checks passed. Not yet done on the live site: a styled export from a real clip, and a real transcription call.

### Added to the same change: Orion-like edits and an editor for them

- Auto now adds, on this device and with no AI cost: a camera move on every scene (punches on each caption beat), sound effects on cuts (made in code), and a pop-up card for a price or number that is actually said.
- Pauses over 0.8 seconds are cut (was 1.2). "Um" and "uh" are cut when the transcript contains them; speech-to-text often leaves them out, so this will not catch all of them.
- "Adjust the edits" lets the person change camera, sound and pop-up text per scene, remove a scene, redo or remove all effects.
- A clip with words already burned in gets gentle zooms and no cards.
- Checked: unit tests, type check, and one render in headless Chromium with stubbed speech (WebM). Not checked: iPhone, real speech.
- Next: bring the nine styles up to the features on Orion's skill pages (screenshots sent 2 Jan). Vox Collage there makes a film from a script with no clip, which is a separate, paid generation feature.

**Merged and live:** PR 68 was merged on 2 Jan (61f1190), on the person's "Go live". It covers the simpler editor, the iPhone decoding fix and the Orion-like edits with their editor.

## 2 January 2027 · The nine styles, brought closer to Orion's skill pages

- Our own drawings, all on this device, showing only words that are said.
- Layers: number counting up, notification plate, title card between sentences. Ribbon: typed captions, a button and click on "buy", "order" and similar, title cards. Neon: chips at the top, key word in a blue block. Velvet: gold orb, glass phone card, gold pill for numbers, rising line only on words about growth or sales. Gold: number count-up, pull quotes, titles. Notes: gliding card, hand-drawn loop. Retro: four backdrops, stamps, warm film. Billboard and Collage unchanged.
- Fixed: two-line captions overlapped the big word. A scene with no words now plays as filmed (the styles thread's fix from PR 66).
- Not built: Orion's Vox Collage makes a film from a script with no clip, which would be a paid generation feature.
- Checked in headless Chromium with stubbed speech on one close-up clip, so the things drawn behind the speaker mostly can't be seen in that test. Not checked: iPhone, real speech. Collage renders slowly here (about 150 s for 10 s of video, software graphics).

**Merged and live:** PR 70 was merged on 2 Jan (3b4b207), on the person's "Go live".

## 2 January 2027 · All nine styles tested after the merge, and what that fixed

- On the person's "test all skills": rendered all nine with Auto's camera moves, sounds and pop-up on a test clip with room above the head. All nine rendered with sound.
- Fixed: the pop-up card hid chips, cards, stamps and count-ups for the whole scene; now only while it is on screen. It covered Ribbon's glass card. In styles that already show a number huge, Auto's card is left out. Layers and Gold drew a counting number over the same big word. Velvet's phone card moved up.
- Headless Chromium with stubbed speech only. Not checked: iPhone, real speech. Renders take about 85 s per 10 s of video here (software graphics); phone speed is unmeasured.

**Merged and live:** PR 72 was merged on 2 Jan (49c1694), on the person's "Go live".
