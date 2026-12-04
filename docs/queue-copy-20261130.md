# Queue copy trim — 2026-11-30

Owner requests deletion of verbose explanatory text in the queued preview. Removed the generic processing paragraph while queued and the paragraph about earlier requests and generation progress. Kept queued state, real ahead count, the waiting-stage label/progress and useful request settings. Active generation retains its existing processing hint. This shared component change applies to English, Chinese, Japanese and Spanish.

No changes to queue eligibility, counting, delays, dispatch, provider polling, credits, payment or popup mechanisms. Only the authorized generator source hash is refreshed in the homepage baseline. Evidence: .artifacts/queue-copy-20261130. No deployment performed.

Validation completed: TypeScript, all 8 multilingual mobile/desktop queue cases and complete Cloudflare build passed. The final build contains 420 public pages and passes homepage/breadcrumb checks. Latest prepared application artifact: .artifacts/queue-copy-20261130/output. No deployment. B retention artwork remains an independent prototype.
