# Credstacks business requirements

**Version 1.0 · 23 December 2026 · Decision draft for founders, product, finance and operations**  
[Product requirements](PRD.md) · [Design review](https://github.com/Aashish3071/credstacks/pull/5)

## 1. Decision and business outcome

Prioritise a dependable product-video workflow for merchants who already have photographs and need fresh paid-social creatives. Add creator-led ads once a presenter can speak an approved script and handle the product credibly. Keep still-image creation available as the low-cost entry point.

The business succeeds when a customer returns to make another accurate, usable ad at a sustainable cost. The first commercial test should establish what customers will pay per approved creative and how often they return. The proposed launch gates below are targets, not measured performance.

## 2. Customer and market position

**Initial market assumption.** Start with India-focused brands using INR, English, Hindi and Hinglish. Begin with packaged products, home accessories and apparel where a visible product can be checked against a photograph. Defer sensitive or regulated claims until a specialist review process exists.

| Segment | Job and buying trigger | What the pilot must prove |
| --- | --- | --- |
| Founder or shop owner | Needs a product launch video this week, has a phone photo and little editing experience | Can reach a credible first export without writing a prompt or sourcing an API key. |
| Performance marketer | Needs fresh hooks for the same SKU and placement | Can change one element, retain the product and distinguish variants in campaign reporting. |
| Small agency | Needs to reuse assets across briefs without mixing brands | Can keep client work separate, justify charges and obtain approval before delivery. Introduce multi-user access later. |

The practical alternatives are a self-shot phone clip, a freelancer, a template editor and a general video model. Compare time to approved output, human effort, consistency, revision cost and total spend. Avoid claims about ad performance until a controlled campaign test supports them.

**Proposed promise.** Bring a product photo and an offer. Direct how the product appears, approve the words and export versions for the placements you use.

## 3. Product portfolio and boundaries

| Offer | Customer value | Commercial treatment |
| --- | --- | --- |
| Photo Studio | Make editable stills and simple motion from an existing photo | Free entry. Apply fair storage and export limits only after publishing them. |
| Product video | Show a reveal, demonstration or detail using approved references | Primary paid beta. Quote by mode, duration, resolution and inputs. |
| Full pack | Get three image concepts with an optional clip | Itemise usage before confirmation. A pack groups outputs and is distinct from buying an allowance. |
| Creator brief | Prepare hook, demo and close for a presenter | Current redesign exports a written plan. It does not produce a speaking video. |
| Creator video | Combine approved presenter, product, script and direction | Paid after identity, speech, rights and cost gates. Include licensing in the quote. |
| Campaign variations | Adapt a winning idea for another hook, language or placement | Later expansion. Distinguish a paid new take from a free edit. |

No media buying, model training, fake consumer reviews, automatic posting or performance guarantees in the initial scope. Do not market multi-reference control, creator dialogue or long-form assembly until the customer can complete those workflows.

## 4. Business requirements

| ID | Requirement | Accountable role | Evidence for release |
| --- | --- | --- | --- |
| BR01 | Make availability and examples truthful on every public page. | Product marketing | Map each claim to a working path or label it planned. Keep permission records for examples. |
| BR02 | Let a new customer complete a free task without model configuration. | Product | Observe first-time users create, edit and save an ad from their own photo. |
| BR03 | Preserve product identity and user-supplied facts. | Creative QA | Pass the PRD product benchmark. Retain reviewer notes and failed examples. |
| BR04 | Make presenter use consensual, traceable and disclosed. | Trust and operations | Rights register, expiry checks, disclosure review and removal drill. |
| BR05 | Make costs predictable. | Finance | Approved quote units, retry rules, receipt and invoice reconciliation by provider. |
| BR06 | Keep paid work recoverable. | Engineering | Duplicate submissions, interrupted work, late responses and failed exports tested. |
| BR07 | Support account access and deletion. | Operations | Verified recovery, account isolation, retention notice and deletion test. |
| BR08 | Prove repeat use and willingness to pay. | Growth | Cohort report connecting approved exports, repeat projects and purchases. |
| BR09 | Permit provider replacement without rewriting customer projects. | Engineering | Replay a representative brief through a second adapter and report lost capabilities. |
| BR10 | Respond to faults before expanding access. | Support | Queue view, cost alerts, refund authority, escalation owner and incident runbook. |

## 5. Pricing and usage policy

The current public plan is a hypothesis. Do not enable checkout on the strength of a marketing table.

| Proposed offer | Advertised scope | Decision before sale |
| --- | --- | --- |
| Free | User-supplied photo, still and short photo motion, editable formats | Set storage, support and abuse budgets. Explain what is sent to external providers. |
| ₹999 one time | 20 image ads, 2 short videos, one product or service, no AI footage | Specify whether image credits cover AI generation. Explain duration, expiry and unspent allowance. |
| ₹2,499 monthly | 40 image ads, 8 short videos, 2 of those with AI footage | Define exact clip lengths, quality, reference limits, renewal, unused balances and cancellation. |
| Premium creator work | No approved retail price | Price separately after measuring presenter fees, reference costs, acceptable-take rates and support. |

**Proposed customer rules**

- An image concept includes its three placement exports. Changing layout, crop, headline or logo on existing media consumes no generation allowance.
- A full pack reserves three image units and an optional clip. Show which account or provider pays. Confirm a new quote before changing the payer.
- Charge only once per completed billable item. Reverse unused reservations. A provider charge for a failed attempt is a business cost unless separate personal-key terms apply.
- If the platform produced a materially incorrect product, route to review and remedy under published terms. A new creative preference is a new generation. Distinguish the two in support decisions.
- Managed credits should be the default for paid customers. Existing personal-key users need an explicit choice before migration. Never bill platform credits and a personal provider account for the same generation.

## 6. Unit economics and launch economics

Use settled invoice data. Track image planning, generated seconds, input seconds, reference surcharges, presenter licensing, automated checks, regeneration, compute, storage, delivery, payment processing and variable support. Record exchange rates and taxes separately. Reconcile costs even when the customer sees a refund.

**Key calculations**

- Cost per approved ad = total variable production cost across all attempts divided by approved distinct ads.
- Net receipts = customer payments minus included taxes, refunds and discounts. Deduct payment fees once as a variable cost.
- Contribution margin = (net receipts − variable costs) divided by net receipts.
- Break-even paid accounts = monthly fixed cost divided by average contribution per paying account, rounded up. This only applies to positive contribution.

**Illustrative budget, not a forecast.** If a cohort yields ₹10,000 in net receipts and the target contribution margin is 60%, all variable costs must stay at or below ₹4,000. If non-generation costs are ₹1,000, the remaining generation budget is ₹3,000. Across 50 approved ads that allows ₹60 per approved ad, or ₹40 per attempt at 1.5 attempts per approval. Track premium clips separately so cheap stills cannot conceal losses.

Before selecting a vendor, check the [Boreal-H3 API terms and metering](https://docs.creatify.ai/api-documentation/boreal/model-boreal-h3) against a paid test invoice. A reference-driven request can carry different rates and input charges. Compare like-for-like costs across providers using the same rights-cleared references. Never derive retail pricing from a promotional per-second rate alone.

## 7. Pilot and measurement plan

Recruit 20 merchants and five paid-social practitioners as a proposed discovery cohort. Obtain permission for reference use and separately for public examples. Collect one current creative, its cost and production time per participant. Each participant makes one still and one vertical product video, then returns for a second brief. Include difficult packaging, reflections, small text and varied lighting.

| Metric | Definition | Proposed decision threshold |
| --- | --- | --- |
| First-session activation | Eligible new workspaces saving a usable export divided by workspaces starting a brief | At least 60% |
| First still speed | Median time from valid reference to first successful still save | Under 5 minutes |
| Product acceptance | Distinct fixed product briefs approved within two takes divided by all tested | At least 27 of 30 |
| Creator acceptance | Distinct cleared creator scripts approved within two takes divided by all tested | At least 24 of 30 |
| Repeat use | Activated workspaces exporting a different project within 14 days divided by eligible activated workspaces | At least 30% |
| Paid intent | Participants agreeing to a specific price after seeing their output | Record count and objections. Validate with actual paid orders before forecasting. |
| Contribution | Net receipts less all variable costs as a share of net receipts | At least 60% in the proposed base case and positive under a retry stress test |
| Critical incidents | Confirmed duplicate charges, cross-account exposure or unauthorised likeness exports | Zero. Stop the affected path immediately. |

Exclude staff, internal samples and test transactions. Report denominators alongside percentages. Separate browser-only, personal-key and managed-credit cohorts. Review weekly by language, mode and provider. A pilot is directional evidence and cannot establish general campaign lift.

## 8. Operating model

**Acquisition.** Demonstrate one product from input through review. Let visitors try a layout before signing up. Use earned examples from consenting pilot brands. Track the route from demo to a real export.

**Retention.** Make a second campaign easier through reusable brand defaults, project history and one-variable revisions. Test return behaviour before expanding a template catalogue.

**Support.** A receipt should contain project ID, payer, quote, actual debit, attempt count and support link. First-line support checks job state and ledger without opening private media. Escalate identity, rights and data incidents immediately. Assign a technical owner for stuck work and a finance owner for discrepancies.

**Risk controls.** Require approved providers and rights terms, private source storage, account isolation tests, customer-visible generation limits and cost alerts. Start with licensed adult presenters. Block unauthorised likenesses, fabricated personal experiences and unsubstantiated product claims. Confirm applicable consumer, privacy, advertising, tax and licensing obligations with qualified advisers before paid release.

## 9. Investment gates and ownership

| Gate | Decision | Stop condition |
| --- | --- | --- |
| A · Design | Product and design review mobile and desktop, including the signed-in journey. | Misleading examples, broken entry paths or inaccessible controls. |
| B · Product beta | Engineering and creative QA benchmark two providers and test recovery under a capped spend. | Uncorrected fidelity failures, cost overruns or missing rights records. |
| C · Creator beta | Trust and product review all three languages and disclosure paths. | Identity drift, unapproved dialogue, missing permission or disclosure. |
| D · Paid release | Finance and operations sign off on pricing, payment reconciliation, support, cancellation and recovery. | Negative unit contribution, duplicate debits or unavailable customer support. |
| E · Expansion | Growth evaluates repeat work and retained contribution by customer segment. | Acquisition grows while approved exports or contribution deteriorate. |

**Decisions outstanding.** Founder to confirm initial market and pilot budget. Product to decide supported durations, acceptable correction policy and whether creator video launches as an add-on. Finance to approve the credit schedule, refund terms and provider contract. Engineering to document supported media limits and test results. No purchase, provider commitment or launch date is authorised by this document.

## 10. Traceability

BR01 and BR02 map to FR01–FR05 and FR17. BR03 and BR04 map to FR03, FR06, FR07, FR10 and FR12. BR05 and BR06 map to FR08, FR09, FR13 and FR16. BR07 maps to FR14 and FR15. BR08 maps to FR11 and the measurement events. BR09 and BR10 map to the provider, recovery and rollout requirements in the [PRD](PRD.md).
