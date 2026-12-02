# OpenAI world manager

Updated 2026-12-02. This implements the first world-development subset in isolated admin tests. Shared-world AI, recorded-proposal replay controls, invention, and the formal fresh-AI performance gate remain future work.

**Deployment check:** direct OpenAI generation was verified on the protected Vercel preview on 2026-12-02 using the repository secret deployed by GitHub Actions. A 100-agent admin run completed a real `gpt-6-luna` evaluation, persisted its audit, and advanced one server turn. OpenAI deliberately proposed no change to the initial fully stocked world. This establishes live generation and audited scheduling, not the full fresh-AI speed benchmark.

## Authority and execution

The world manager uses OpenAI. It is separate from each player's initially untrained, locally learned action policy. OpenAI never chooses agent actions, modifies model weights, invents executable rules, or receives account emails or teaching datasets.

At a configured simulated turn, the server holds logical advancement and supplies OpenAI with the authoritative world snapshot, recent events, permitted operations, and configuration version. Structured output contains an explanation and zero to three operations. No change is a valid result. The server validates the complete proposal on a copy, then commits the resulting world and audit outcome together in Neon using a run revision and lease check. Provider calls never hold a database transaction open. A pause or changed revision discards an in-flight result.

Supported operations adjust resource stock, add temporary hazard patches, or remove generated patches. Checks enforce stock 0–20, configured deltas, existing resource identifiers, eligible cells, patch size, total hazard coverage, and depot protection. Initial hazards cannot be removed. Temporary patches expire at a server turn boundary. One invalid operation rejects the whole proposal. The prototype has no tool execution or arbitrary code generation.

`game/world-ai-provider.ts` calls the AI SDK with an allowlisted OpenAI model, a structured schema, low reasoning, a 1,500-token output limit, and no automatic retries. Default model: `gpt-6-luna`; alternate: `gpt-5.4-mini`. The system instruction version is `spark-world-v1`. Input is capped at 24,000 UTF-8 bytes, including instructions.

## Credentials and hosting

| Setting | Purpose | User action |
| --- | --- | --- |
| `DATABASE_URL` | Pooled Neon application connection | Already configured separately for production and preview |
| `NEON_AUTH_BASE_URL` | Branch-specific Neon authentication | Already configured |
| `NEON_AUTH_COOKIE_SECRET` | Server session protection | Already configured as an encrypted variable |
| `FIRST_SPARK_ADMIN_EMAILS` | Verified-email administrator allowlist | Already configured for the project owner's accounts |
| Vercel deployment OIDC | Authenticate Vercel AI Gateway requests | Enabled on the project; account access and credits must be available |
| `OPENAI_API_KEY` | Direct OpenAI authentication | Manage as a GitHub repository or environment secret; deployment syncs its encrypted Vercel runtime copy |
| `DATABASE_URL_UNPOOLED` | Direct connection for migration tooling | Local migration setup only; not needed by deployed functions |

If `OPENAI_API_KEY` is present, requests go directly to OpenAI. Otherwise the app uses Vercel AI Gateway with deployment OIDC and routing restricted to provider `openai`. There is no fallback to another provider or to fabricated world output. A funded Gateway account or a funded OpenAI API account is required for paid usage. No key belongs in client code, a `NEXT_PUBLIC_` variable, source control, or chat.

GitHub Actions secrets and variables are the source of truth for keys and configuration; see [deployment setup](github-deployment.md). After changing GitHub values, run the workflow for the affected environment. Check access in Admin studio; a successful access check verifies credentials or available Gateway credits, not a successful generation. A completed AI turn and its audit record establish generation access. On errors, the run pauses with a readable reason and retains committed state.

## Admin controls and limits

Create an isolated admin run, check OpenAI access, enable world AI, and apply its settings. Use **Run one AI turn** to evaluate immediately and advance one server turn. Automatic runs evaluate at the configured logical cadence. Fresh AI accepts requested 1x or 10x pace; world-AI-off runs also offer 100x. Provider wait time is included in measured achieved pace and is never skipped to meet a multiplier. Four-minute server sessions remain the execution boundary.

Admins can select balanced, exploration, or cooperation guidance; evaluation interval; operation allowance; stock delta; patch size, coverage, and duration; timeout; request cap; and an AI spending allowance. Cooperation guidance is limited to shared-resource opportunities within these existing mechanics, not implemented cooperative construction. Changes require a paused run and increment the configuration version. Enabling AI or changing its cadence schedules the next evaluation from the editing turn. Existing hazard expiry times remain unchanged. New runs start with world AI off.

Defaults are 600 turns between evaluations, one operation, a stock delta up to five, four cells per new patch, 10% total hazard coverage, 600-turn patch lifetime, and a 30-second timeout. Limits allow at most 20 requests and a $1 AI allowance per run; defaults are ten requests and $0.30. These prototype AI-only controls do not implement the broader proposed all-compute run budget.

Before each provider request, the server durably reserves $0.03 and consumes one request. If a provider-reported cost is available, it replaces that reservation. Unknown costs, timeouts, crashes, and discarded results retain their reservation. Direct OpenAI does not return a billing amount in this response, so its reservations remain. This is conservative application accounting, not an absolute provider billing cap: prices can change and a canceled call may still be charged. Provider-side budgets are managed separately. At a request/allowance limit, the test pauses before another call.

## Audit and verification

The `world_ai_events` table records the exact input snapshot, proposal, outcome, effective turn, model, prompt/configuration versions, token counts, latency, cost when supplied, and generation identifier when supplied. Owner and admin checks protect audit access. Audit outcomes include pending, applied, no change, failed, and discarded. An interrupted request is not silently retried. Resume advances toward the next cadence; an explicit AI turn can request another evaluation within the remaining allowance.

Automated tests cover atomic rejection, hazard placement/expiry, bounded configuration, snapshot size/privacy, deterministic application, verified admin authorization, one audited commit, no advancement while awaiting AI, pause winning over a response, provider failure without retries, spending reservations, and cadence changes. They inject a provider fixture and are distinct from hosted OpenAI smoke checks. See [implementation status](implementation-status.md) for the current hosted evidence and remaining acceptance work.

## Player briefing interpreter

The [briefing prototype](agent-briefings.md) reuses the existing server-only OpenAI credential to translate reviewed player text into bounded objectives. This is a separate request and audit from world management, with its own request limits. It cannot modify the world or select agent actions. No additional GitHub or Vercel secret is needed.
