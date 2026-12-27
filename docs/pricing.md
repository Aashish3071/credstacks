# Credits, plans and what an ad costs us

**1 credit makes 1 AI image or 1 second of finished video.** Every price, allowance and cost lives in `lib/studio/credits.ts`. Change it there, and the site, the studio and the price check follow. `tests/credits.test.ts` fails if any plan or recharge could sell a credit for less than 1.1 times its cost.

These costs are calculated from Vercel AI Gateway's published prices on 27 December 2026. No real ad has been made yet, so none of them is measured.

## Cost of one ad

| Ad | Credits | Cost if nothing fails | Cost with 25% added for failures | Our cost a credit |
|---|---|---|---|---|
| AI image ad | 1 | $0.10 | $0.12 | $0.125 |
| Product video, 15 s (3 shots) | 15 | $1.57 | $1.96 | $0.131 |
| Product video, 30 s (4 shots) | 30 | $2.67 | $3.33 | $0.111 |
| Product video, 30 s (5 shots) | 30 | $2.76 | $3.46 | $0.115 |
| UGC video, 30 s | 30 | $2.08 | $2.61 | $0.087 |

The 25% is a guess at how many pictures and clips fail our checks. We pay for those and give the customer their credits back.

## Plans and recharges

| | Price with GST | Credits | Image ads | or 15 s product videos | or 30 s UGC videos | We keep a credit | Left after AI cost |
|---|---|---|---|---|---|---|---|
| Small business | ₹699 | 32 | 32 | 2 | not included | $0.195 | 33% to 43% |
| Starter | ₹1,299 | 60 | 60 | 4 | 2 | $0.193 | 32% to 55% |
| Pro | ₹4,499 | 230 | 230 | 15 | 7 | $0.174 | 25% to 50% |
| Agency | ₹7,999 | 425 | 425 | 28 | 14 | $0.168 | 22% to 48% |
| 20 credits | ₹499 | 20 | 20 | 1 | 0 | $0.222 | 41% to 61% |
| 40 credits | ₹999 | 40 | 40 | 2 | 1 | $0.223 | 41% to 61% |
| 110 credits | ₹2,499 | 110 | 110 | 7 | 3 | $0.203 | 35% to 57% |

"We keep" is the price after 18% GST and a 2.36% payment fee, at ₹92.42 to the dollar. "Left after AI cost" runs from the most expensive kind of ad to the cheapest, if a customer spends every credit. Hosting, storage, email, income tax and support still come out of it.

Recharges cost a little more per credit than any plan. The Small business plan is for image ads and product videos only. Accounts don't have a plan yet, so the studio can't refuse UGC for it until payments are built. Payments aren't connected, so nothing can be bought yet, and credits aren't added automatically each month.

## If real costs turn out lower

Raise the allowances before lowering quality. The image cost and the failure share are both set on the cautious side. Filming at 480p instead of 768p would also cut the cost, but it shows.
