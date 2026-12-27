# Credits, plans and what an ad costs us

**1 credit = 1 image.** A 15-second product video uses 7 credits, and a 30-second product or UGC video uses 15. Lengths in between use half a credit a second, rounded down. Every price, allowance and cost lives in `lib/studio/credits.ts`. Change it there, and the site, the studio and the price check follow. `tests/credits.test.ts` fails if any plan or recharge could sell a credit for less than 1.1 times its cost.

These costs are calculated from Vercel AI Gateway's published prices on 27 December 2026. No finished ad has been made yet, so none of them is measured. A first test of image models on 28 December, from text only, cost $0.035 an image on GPT Image 2.6, $0.032 on FLUX 3.1, $0.02 on Seedream 5.5 and $0.01 on Muse Image 2.0. Seedream printed "AI generated" on its images. The owner chose Muse. The table counts $0.02 an image, to leave room for reference photos.

## Cost of one ad

| Ad | Credits | Cost if nothing fails | Cost with 25% added for failures | Our cost a credit |
|---|---|---|---|---|
| AI image ad | 1 | $0.04 | $0.05 | $0.050 |
| Product video, 15 s (3 shots) | 7 | $1.39 | $1.73 | $0.248 |
| Product video, 30 s (4 shots) | 15 | $2.43 | $3.03 | $0.202 |
| Product video, 30 s (5 shots) | 15 | $2.46 | $3.08 | $0.205 |
| UGC video, 30 s | 15 | $1.85 | $2.31 | $0.154 |

The 25% is a guess at how many pictures and clips fail our checks. We pay for those and give the customer their credits back.

## Plans and recharges

| | Price with GST | Credits | Image ads | or 15 s product videos | or 30 s UGC videos | We keep a credit | Left after AI cost |
|---|---|---|---|---|---|---|---|
| Starter | ₹399 | 10 | 10 | 1 | not included | $0.356 | 30% to 86% |
| Growth | ₹999 | 30 | 30 | 4 | 2 | $0.297 | 17% to 83% |
| Pro | ₹2,499 | 76 | 76 | 10 | 5 | $0.293 | 15% to 83% |
| Agency | ₹5,999 | 185 | 185 | 26 | 12 | $0.289 | 14% to 83% |
| 10 credits | ₹499 | 10 | 10 | 1 | 0 | $0.445 | 44% to 89% |
| 20 credits | ₹999 | 20 | 20 | 2 | 1 | $0.445 | 44% to 89% |
| 55 credits | ₹2,499 | 55 | 55 | 7 | 3 | $0.405 | 39% to 88% |

"We keep" is the price after 18% GST and a 2.36% payment fee, at ₹92.42 to the dollar. "Left after AI cost" runs from the most expensive kind of ad to the cheapest, if a customer spends every credit. Hosting, storage, email, income tax and support still come out of it.

Recharges cost a little more per credit than any plan. The Starter plan is for image ads and product videos only. Accounts don't have a plan yet, so the studio can't refuse UGC for it until payments are built. Payments aren't connected, so nothing can be bought yet, and credits aren't added automatically each month.

## If real costs turn out lower

Raise the allowances before lowering quality. The failure share is a cautious guess. The thinnest case is a product video of five 4-second shots, which leaves about 10% on Agency. Filming at 480p instead of 768p would also cut the cost, but it shows.
