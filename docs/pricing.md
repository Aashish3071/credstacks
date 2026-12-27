# Credits, plans and what an ad costs us

**1 credit = 1 image.** A product video uses 9 credits for 15 seconds and 18 for 30. A 30-second UGC video uses 15. Lengths in between are priced by the second and rounded up. Product videos cost more because the model that films products costs $0.08 a second and the one that films presenters costs $0.05. Every price, allowance and cost lives in `lib/studio/credits.ts`. Change it there, and the site, the studio and the price checks follow.

These costs are calculated from Vercel AI Gateway's published prices on 27 December 2026. No finished ad has been made yet, so none of them is measured. A first test of image models on 28 December, from text only, cost $0.035 an image on GPT Image 2.6, $0.032 on FLUX 3.1, $0.02 on Seedream 5.5 and $0.01 on Muse Image 2.0. Seedream printed "AI generated" on its images. The owner chose Muse. The table counts $0.02 an image, to leave room for reference photos.

## Cost of one ad

| Ad | Credits | Cost if nothing fails | Cost with 25% added for failures | Our cost a credit |
|---|---|---|---|---|
| AI image ad | 1 | $0.05 | $0.05 | $0.055 |
| Product video, 15 s (3 shots) | 9 | $1.56 | $1.91 | $0.213 |
| Product video, 30 s (4 shots) | 18 | $2.64 | $3.26 | $0.181 |
| Product video, 30 s (5 shots) | 18 | $2.68 | $3.32 | $0.184 |
| UGC video, 30 s | 15 | $2.04 | $2.51 | $0.167 |

Both costs include storage with about ten plays, free storyboards (three rounds for a video), and 4.13% for a card's foreign currency markup and the GST on it. The 25% is a guess at how many pictures and clips fail our checks. We pay for those and give the customer their credits back.

## Plans and recharges

| | Price with GST | Credits | Images | or 15 s product videos | or 30 s UGC videos | We keep after GST and fees | Left: images only | Left: 15 s product videos only | Left: UGC only | Left: an even mix |
|---|---|---|---|---|---|---|---|---|---|---|
| Starter | ₹399 | 10 | 10 | 1 | not included | ₹329 | ₹278 (85%) | ₹131 (40%) | not included | ₹205 (62%) |
| Growth | ₹999 | 30 | 30 | 3 | 2 | ₹823 | ₹671 (81%) | ₹231 (28%) | ₹357 (43%) | ₹420 (51%) |
| Pro | ₹2,499 | 76 | 76 | 8 | 5 | ₹2,059 | ₹1,673 (81%) | ₹559 (27%) | ₹878 (43%) | ₹1,037 (50%) |
| Agency | ₹5,999 | 185 | 185 | 20 | 12 | ₹4,942 | ₹4,003 (81%) | ₹1,291 (26%) | ₹2,069 (42%) | ₹2,454 (50%) |
| 10 credits | ₹499 | 10 | 10 | 1 | 0 | ₹411 | ₹360 (88%) | ₹214 (52%) | ₹256 (62%) | ₹277 (67%) |
| 20 credits | ₹999 | 20 | 20 | 2 | 1 | ₹823 | ₹721 (88%) | ₹428 (52%) | ₹512 (62%) | ₹554 (67%) |
| 55 credits | ₹2,499 | 55 | 55 | 6 | 3 | ₹2,059 | ₹1,780 (86%) | ₹973 (47%) | ₹1,205 (59%) | ₹1,319 (64%) |

"We keep" is the price after 18% GST and a 2.36% payment fee. "Left" takes the cost of the ads off that, at ₹92.88 to the dollar, for a customer who spends every credit. The even mix splits the credits equally between the kinds of ad. Hosting and the database, about $40 a month in all, still come out of it, and so do income tax, support and marketing.

The GST we pay on foreign services is claimed back, which needs a GST registration.

Recharges cost more per credit than any plan. The Starter plan is for image ads and product videos only. Accounts don't have a plan yet, so the studio can't refuse UGC for it until payments are built. Payments aren't connected, so nothing can be bought yet, and credits aren't added automatically each month.

## What stops a loss

- `tests/credits.test.ts` fails if any plan or recharge keeps less than 1.2 times what a credit costs, for every length and shape of video the planner can make.
- A second check covers a bad month: ₹99.82 to the dollar (the weakest of 2026), 40% of attempts failing, voice lines that run three seconds over, and the presenter model charging for its reference pictures. The AI bill is still covered.
- Storyboards are free but cost us about $0.03 a round. An account needs the credits to film one, and gets ten rounds in 30 days plus one for every three credits it has spent.

## Many people at once

The gateway takes payment from a prepaid balance, so the money has to be there before the ads are made. A hundred people each starting one job at once, split evenly between a pack of three images, a 30-second product video and a UGC video, would cost about $196. If the balance runs out, AI ads stop until it is topped up. When a service says it is busy, the job waits and tries again.

## If real costs turn out lower

Raise the allowances before lowering quality. Filming at 480p instead of 768p would also cut the cost, but it shows.
