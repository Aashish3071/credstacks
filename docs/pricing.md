# Credits, plans and what an ad costs us

**1 credit = 1 image.** A 15-second product video uses 7 credits, and a 30-second product or UGC video uses 15. Lengths in between use half a credit a second, rounded down. Every price, allowance and cost lives in `lib/studio/credits.ts`. Change it there, and the site, the studio and the price check follow. `tests/credits.test.ts` fails if any plan or recharge could sell a credit for less than 1.1 times its cost.

These costs are calculated from Vercel AI Gateway's published prices on 27 December 2026. No finished ad has been made yet, so none of them is measured. A first test of image models on 28 December, from text only, cost $0.035 an image on GPT Image 2.6, $0.032 on FLUX 3.1, $0.02 on Seedream 5.5 and $0.01 on Muse Image 2.0. Seedream printed "AI generated" on its images.

## Cost of one ad

| Ad | Credits | Cost if nothing fails | Cost with 25% added for failures | Our cost a credit |
|---|---|---|---|---|
| AI image ad | 1 | $0.10 | $0.12 | $0.125 |
| Product video, 15 s (3 shots) | 7 | $1.57 | $1.96 | $0.280 |
| Product video, 30 s (4 shots) | 15 | $2.67 | $3.33 | $0.222 |
| Product video, 30 s (5 shots) | 15 | $2.76 | $3.46 | $0.230 |
| UGC video, 30 s | 15 | $2.08 | $2.61 | $0.174 |

The 25% is a guess at how many pictures and clips fail our checks. We pay for those and give the customer their credits back.

## Plans and recharges

| | Price with GST | Credits | Image ads | or 15 s product videos | or 30 s UGC videos | We keep a credit | Left after AI cost |
|---|---|---|---|---|---|---|---|
| Small business | ₹399 | 10 | 10 | 1 | not included | $0.356 | 21% to 65% |
| Starter | ₹1,299 | 30 | 30 | 4 | 2 | $0.386 | 27% to 68% |
| Pro | ₹4,499 | 115 | 115 | 16 | 7 | $0.349 | 20% to 64% |
| Agency | ₹7,999 | 210 | 210 | 30 | 14 | $0.340 | 18% to 63% |
| 10 credits | ₹499 | 10 | 10 | 1 | 0 | $0.445 | 37% to 72% |
| 20 credits | ₹999 | 20 | 20 | 2 | 1 | $0.445 | 37% to 72% |
| 55 credits | ₹2,499 | 55 | 55 | 7 | 3 | $0.405 | 31% to 69% |

"We keep" is the price after 18% GST and a 2.36% payment fee, at ₹92.42 to the dollar. "Left after AI cost" runs from the most expensive kind of ad to the cheapest, if a customer spends every credit. Hosting, storage, email, income tax and support still come out of it.

The Small business plan is priced to be affordable, so its credits cost less than Starter's. Recharges cost a little more per credit than any plan. The Small business plan is for image ads and product videos only. Accounts don't have a plan yet, so the studio can't refuse UGC for it until payments are built. Payments aren't connected, so nothing can be bought yet, and credits aren't added automatically each month.

## If real costs turn out lower

Raise the allowances before lowering quality. The image cost and the failure share are both set on the cautious side. Filming at 480p instead of 768p would also cut the cost, but it shows.
