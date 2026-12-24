# Credstacks product requirements

**Version 1.0 · 23 December 2026 · Proposed scope for product, design, engineering and QA**  
[Business requirements](BRD.md) · [Design review](https://github.com/Aashish3071/credstacks/pull/5)

## 1. Product decision

Build a self-service ad production workspace for a person who has a product, a phone photo and a specific offer. The first generation milestone is a short vertical commercial that preserves the product. The next milestone is a disclosed, creator-led demonstration with an approved script. Keep the original product, creative choices, costs and export versions attached to the same project.

The first success is a usable export. Generating ten unusable takes is a failure even when every provider request succeeds.

## 2. Delivery boundaries

| Stage | Customer capability | Evidence required |
| --- | --- | --- |
| Existing source | Account or local work, reusable brand assets, stills, six-second photo motion, optional AI media, full packs where enabled, library, canvas editing and PNG or MP4 export | Implementation exists. Verify production configuration and output quality separately. |
| Design PR | Compact public site, reference and concept stills, live placement demo, direct image and video entry, text-only creator brief, revised Studio | Review desktop and mobile, keyboard paths, sign-in and download. The contact sheet is illustrative. |
| P0 private beta | Reference-led product shots, start and end control where supported, a persistent creative brief, generation estimates, review and recovery | Pass the product benchmark and account isolation tests. |
| P0 paid launch | Approved creator catalogue, scripted creator demos with audio and captions, reliable credits, billing, support and disclosure | Pass the creator, billing and operational gates below. |
| P1 expansion | Multi-scene cuts, saved cast across campaigns, more languages, collaboration, controlled creative tests and higher resolutions | Prioritise against repeat use, cost and review outcomes. |

Exclude proprietary model training, ad buying, guaranteed performance, unrestricted face or voice cloning, automatic publishing and fabricated first-person endorsements from the first release.

## 3. Users and jobs

- **Shop owner.** Launch one SKU without writing prompts. Start from a phone photo, confirm the offer and export a vertical demo.
- **Paid social manager.** Produce two hook variations against the same approved product, script body, presenter and CTA. Compare them with the original and export labelled files.
- **Agency producer.** Keep client brands and assets separate. In the first release use one isolated workspace per client. Shared roles and approval links follow later.
- **Operations reviewer.** Resolve a stuck job, disputed debit or rejected output using a traceable project history and limited access.

## 4. Interaction design

The public navigation covers a working layout demo, the guide, pricing and authentication. The homepage shows a single product across reference, presenter and product photography. Identify source assets and illustrative concepts. Never show play controls on stills. Replace concepts with verified renders only when each example has a reproducible input and release permission.

| Studio surface | Primary decision | Behaviour |
| --- | --- | --- |
| Library | Continue or create | Show recent work and statuses first. Search and filter by type. Show sample businesses only before a user has their own assets. |
| Create | Choose an output | Offer Product video, Image ad and Full pack where supported. Show one relevant form, a persistent preview and a single generation action. |
| Creator brief | Approve what the creator should say and do | Current version exports text only. P0 saves versioned scripts, shot directions and selected references. |
| Brand kit | Set reusable defaults | Name, category, logo, palette, font and source media. Updating defaults must not silently rewrite approved exports. |
| AI keys and usage | Understand who pays | Retain optional personal keys for existing workflows. Managed credits are the default for the paid experience. |
| Editor | Check the creative and make precise edits | Canvas in the centre, contextual inspector, undo and redo, placement selection and download. Hide global navigation during editing. |

**Layout rules.** Use a warm paper background for public pages and charcoal controls around artwork in Studio. Reserve vermilion for identity and emphasis. Keep a single page title, short labels, one preview and compact rows. At phone widths, move navigation below the work, stack settings, preserve touch targets and keep the selected field clear of the keyboard. Use visible focus, text status labels, reduced-motion support and accessible names. Test at 320, 390, 768, 1024 and 1440 CSS pixels.

## 5. Functional requirements and acceptance

| ID | Requirement | Acceptance test |
| --- | --- | --- |
| FR01 | Keep entry intent through authentication. | Open a direct video link signed out. After login or account creation, the requested tool opens. If only local mode is available, show its limits before saving. |
| FR02 | Create a project from a brand and references. | Accept a supported product photo, show a thumbnail, allow replace and removal. Flag blurred or incompatible files before billing. Keep the original untouched. |
| FR03 | Assign specific roles to inputs. | Product, person, scene, motion, audio, opening frame and closing frame are distinct. Reject conflicting modes and explain how to fix them. |
| FR04 | Collect a compact brief. | Require product, goal and source media for product video. Offer optional facts, price, audience, language and CTA. Show advanced settings only on request. |
| FR05 | Direct a product shot. | Select reveal, detail or use demonstration. Choose an available duration and placement. Preview the opening crop. Unsupported closing-frame controls cannot be submitted. |
| FR06 | Direct a creator ad. | Select a cleared presenter, camera style and interaction. Approve hook, demonstration and close. Block generation without rights, disclosure selection or approved copy. |
| FR07 | Ground copy in user facts. | Reject invented discounts, guarantees, certifications and personal experiences. Show the offending line and allow correction. Preserve approved spelling and numbers across languages. |
| FR08 | Make price explicit. | Show duration, quality, paid extras, payer, estimated credits and remaining balance. Changes invalidate the quote. Requires explicit confirmation before billable work. |
| FR09 | Generate asynchronously. | Duplicate submissions with the same request ID produce one job and one reservation. Refresh, sign-out and reconnect retain status. Jobs survive an interrupted worker. |
| FR10 | Review against the original. | Present source and output together, sample multiple frames, check product, label, hands, speech and closing frame. Distinguish passed, failed and unverified. |
| FR11 | Revise only what changed. | A hook variation retains product and other approved settings. A crop, logo, headline or caption edit creates no provider charge. A new take shows a new quote. |
| FR12 | Export a placement. | Verify 9:16, 4:5 and 1:1 separately. Warn on cropping, overflow and caption collisions. PNG for stills, MP4 for video. Verify downloaded files independently. |
| FR13 | Support a full pack. | Three stills and an optional clip share a parent project. A failed child can be retried without regenerating its siblings. Show each child’s cost and state. |
| FR14 | Manage the asset lifecycle. | A user can find, rename, duplicate, download and delete owned work. Revoking a source prevents future use. Deletion explains dependencies and recovery. |
| FR15 | Manage the account. | Verify email before funded trials, recover a password, revoke sessions and request deletion. Signing out clears local sensitive state and prevents cross-account previews. |
| FR16 | Manage service access. | Validate membership and available credits on the server for every request. Support verifiable payment events, renewals, cancellation, failures and refunds. |
| FR17 | Provide an honest fallback. | If AI is unavailable, preserve the draft, explain options and offer a free photo workflow. Do not silently swap a paid provider or substitute a photo animation for generated footage. |

## 6. Reference workflows

**Product test case.** A merchant supplies front and side photos of a red travel cup. The brief requests a slow vertical reveal with a final logo close-up. The shot must retain the lid, silhouette, emblem and colour. Block a full rotation when a required unseen surface cannot be verified. Keep price and CTA as editable overlays. Export a 9:16 master and inspect the 4:5 crop.

**Creator test case.** Use the same cup with a licensed adult presenter. The hook asks where the cup fits in a morning routine. The demo shows the cup beside a bag. The closing line directs viewers to the product page. The script must not imply personal purchase, leak resistance or a discount unless supported. The reviewer checks lip sync, grip, identity and disclosure before export.

**Language test case.** Approve English, Hindi and Hinglish separately. Check numerals, script display, brand pronunciation and reading time with a fluent reviewer. When speech is unsupported, offer the brief or subtitles and identify the limitation.

## 7. Media pipeline

1. Validate file signatures, ownership, supported duration, rights and provider limits. Store references privately. Generate a small working copy and preserve the source.
2. Save a versioned brief containing facts, language, presenter, scene, camera, requested endpoints and protected details. Generate a shot plan and require approval.
3. Resolve a provider using declared support for input roles, audio, duration, ratios, region and price. Show the complete quote. Keep the provider API behind an adapter.
4. Reserve usage and queue the job transactionally. Issue scoped temporary asset access. Persist external IDs, deadlines, attempts and cost records before handoff.
5. Ingest results, check multiple frames, compare dialogue with approved lines and retain review reasons. A missing checker response must produce an unverified state.
6. Compose editable overlays, verified captions and disclosure separately. Preserve native audio where present. Check start and end sync after encoding. Produce the requested export only after review.

**Provider research.** Evaluate [Boreal-H3](https://docs.creatify.ai/api-documentation/boreal/model-boreal-h3) against current integrations using identical approved inputs. Its documented modes include text, opening and optional closing frames, and reference media. Treat these as separate capabilities. Select duration and resolution from current API constraints. Reference audio is direction, not a guarantee of exact playback. Confirm commercial use, storage, consent terms, available regions, response times and actual invoiced cost before selection.

## 8. State, storage and resilience

| Object | Essential fields and invariants |
| --- | --- |
| Workspace and brand | Owner, membership, settings, brand version and account state. Scope every lookup by authorised workspace. |
| Asset and consent | Private object ID, source, owner, media type, rights scope, expiry, removal state and derived asset links. |
| Project and brief | Brand snapshot, goal, approved facts, reference roles, shot order, language, transcript, approval and parent version. |
| Generation job | Unique request ID, provider, external ID, input version, state, lock expiry, next check, failure reason and actual cost. |
| Review and export | Check results, timestamps, reviewer, disclosure, output geometry, file ID and retained source version. |
| Usage ledger | Immutable reservation, capture, release, refund and adjustment entries. Tie each to a stable job or payment ID. |

Extend the current Next.js, Neon, private Blob and canvas stack. Preserve existing Studio items and API contracts. Add project relationships incrementally. Run migrations against an isolated database first and keep readers compatible with pre-migration records.

Job progression is draft → approved → reserved → queued → running → review → ready → exported. Queue or provider failure ends in failed or cancelled. Release unspent reservations once. For an uncertain provider response, reconcile the external ID before any retry. Never create a second billable request on a timeout alone. Stale leases need a scheduled recovery path. Personal-key work may require a return to Studio. Show that status explicitly.

## 9. Verification and release

| Gate | Proposed pass condition |
| --- | --- |
| Product fidelity | At least 27 of 30 fixed product briefs yield an acceptable take in two attempts. Zero approved takes with materially wrong branding, price or unsupported claims. |
| Creator quality | At least 24 of 30 scripts pass within two attempts, with 10 per launch language. Two reviewers score identity, hands, pronunciation, timing and claim accuracy. Resolve disagreements before counting. |
| Billing | Duplicate, delayed and out-of-order payment and job events reconcile to one correct balance. Test concurrent attempts against the last credit. |
| Reliability | Run a controlled test of 25 simultaneous submissions, worker interruption, stale callback, reconnect and cancellation. No lost work or double debits. Increase only after measuring limits. |
| Performance | Proposed p75 public LCP under 2.5 seconds and p95 acknowledgement under 3 seconds, excluding media transfer and rendering. Measure provider latency separately. |
| UI and media | Verify keyboard, reduced motion, narrow screens, Hindi line breaks, failed uploads, empty states, MP4 playback and export with and without sound on mobile Safari and Chrome. |
| Safety | Deny cross-workspace asset access, expired presenter use and unapproved publication. Unavailable checks never appear as passed. |

Track brief_started, reference_added, brief_approved, estimate_confirmed, job_started, job_finished, review_decided, export_completed and refund_posted. Include opaque project and workspace IDs, mode, language, duration, latency, cost and reason codes. Exclude raw scripts, photos, email addresses, secrets and signed URLs. Measure genuine file saves separately from export requests.

**Rollout.** Start with staff and rights-cleared products. Enable a capped invite cohort by workspace, then creator trials and finally billing. Gate each provider and output type separately. On a critical incident disable new paid jobs, preserve access to existing downloads, reconcile unsettled usage and notify affected customers. See the BRD for commercial gates and responsible roles.
