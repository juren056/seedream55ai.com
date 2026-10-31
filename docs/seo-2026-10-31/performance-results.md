# Performance evidence — 2026-10-31

Navigation Lighthouse 13.6.0 in headless Chromium with device emulation. Scores are laboratory measurements, not field Core Web Vitals or INP. No ranking or conversion uplift is inferred.

## Original and first publication

Initial publication: `182d525076af`. The original desktop-home attempt failed with a DevTools protocol timeout; the successful retry is shown below and the failed attempt remains in local evidence.

| URL                         | Device  | Before LCP / TBT (ms) | Published LCP / TBT (ms) | Before / published CLS |
| --------------------------- | ------- | --------------------- | ------------------------ | ---------------------- |
| /                           | mobile  | 2035 / 1294           | 1970 / 2369              | 0.0000 / 0.0000        |
| /                           | desktop | 1861 / 39             | 1814 / 71                | 0.0047 / 0.0047        |
| /prompts                    | mobile  | 1575 / 978            | 1746 / 740               | 0.0000 / 0.0000        |
| /prompts                    | desktop | 745 / 32              | 663 / 31                 | 0.0024 / 0.0024        |
| /ai-product-photo-generator | mobile  | 1434 / 956            | 1441 / 786               | 0.0000 / 0.0000        |
| /ai-product-photo-generator | desktop | 834 / 14              | 1110 / 16                | 0.0000 / 0.0000        |
| /blog/seedream-model-guide  | mobile  | 4102 / 1013           | 6071 / 470               | 0.0000 / 0.0000        |
| /blog/seedream-model-guide  | desktop | 1329 / 34             | 1312 / 5                 | 0.0000 / 0.0000        |

## Final live application repeat runs

Version `8f1d92c21920`. These runs followed build/UI work; all completed successfully. Both article runs are retained.

| Run              | Score | LCP (ms) | TBT (ms) | CLS    |
| ---------------- | ----- | -------- | -------- | ------ |
| home-mobile      | 0.78  | 1732     | 844      | 0.0000 |
| home-desktop     | 0.70  | 4131     | 130      | 0.0047 |
| article-mobile-1 | 0.73  | 3951     | 510      | 0.0000 |
| article-mobile-2 | 0.55  | 8227     | 692      | 0.0000 |

## Assessment

Results vary substantially: desktop-home and article repeat runs include slower LCP readings. Do not select only the fastest run or claim a consistent LCP improvement. Mobile main-thread blocking also remains material. Further trace profiling and sufficient field samples are required; field INP is [NEEDS VERIFICATION].

Responsive article covers select 384px resources at the tested mobile viewport and full-size resources on desktop. The image-delivery audit estimated savings fell from about 236 KiB to 48 KiB. This demonstrates reduced image overdelivery, not an overall page-speed or SEO outcome.

Final live startup JavaScript gzip budgets pass: home 460,168 bytes (900,000 budget), model-guide article 546,193 (900,000), Chinese prompts 506,070 (1,200,000). New case handoff adds roughly 10–11 KiB versus the original version; unused-JS optimization is not claimed complete.

Raw reports are retained under ignored `.artifacts/seo-20261031/performance-before/`, `performance-after/`, and `performance-final/`. They are local evidence, not public account exports.
