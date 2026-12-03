# M0 implementation status

**Solo bot validation milestone (2026-12-03):** the owner remains the only human player. A private Bot simulations studio now provides 1/10/100-participant experiments, matched seed/build comparisons, renewable fiber, finite ore, processed alloy, carrying frames and a shared field station. Vercel Workflow orchestrates bounded, replay-safe batches against Neon checkpoints; saved reports, trial replay and optional frozen Spark participation are included. See [the exact mechanics and execution contract](bot-simulations.md). This milestone does not add other human players, live-world rewards from test runs, learned construction, or invention.

All 66 game/API tests, two compiled-workflow integration tests, TypeScript and the production build passed locally. Checks cover material accounting, concurrent actions, untouched source agents, deterministic replay, private API permissions, durable retries, pause races and budget stopping. Compiled workflow integration checks execute the actual workflow and steps against PGlite, replacing only the hosting pool adapter. In nine local 1,200-turn trials (seeds 42–44, populations 1/10/100), every cohort completed the field station. Station completion ranged from turn 122–160 for one bot, 29–47 for ten bots, and 29–40 for 100 bots. These are engine/SQL checks, not the formal hosted six-hour speed gate or human usability evidence.

**Resource visibility update implemented:** depleted deposits have dashed outlines, empty stock bars and a zero badge. Selecting a deposit shows exact stock and replenishment timing; overlapping objects have a chooser. A shared type definition supplies names, symbols, shapes and palette roles for future resource types. Current worlds still simulate one generic material. This update requires no migration or additional retraining. See [the resource display contract](ui-design.md#implemented-resource-presentation-2026-12-02).

The earlier resource-visibility [protected preview](https://first-spark-preview-jcschrod.vercel.app/) was verified on runtime commit `4d13da702be2f7a9b11e6b5708da0aaf443178a9`, deployment `dpl_FPuG2YYMfvcfAduqjKr7MayX8DJh`. Hosted checks returned ready/200 for health, 401 for the unsigned game API, and 200 for the app and resource styles. All 57 automated tests, TypeScript and production bundling passed locally; map/inspector server-render checks also passed. Interactive device and screen-reader QA remains outstanding. Production needs a new deployment from updated main and remains gated by owner approval; the older pending workflow #11 predates both this update and the reliability fixes.

**Earlier agent reliability update:** progress-aware stall recovery, richer v2 observations, terminal failure learning, matched practice validation with best-checkpoint adoption, and inspectable/exportable action logs extend the briefing prototype. Existing v1 learned policies are archived and require fresh practice; builds, inventory, active briefings and earned ledgers are preserved. See [the exact contract, migration and evidence](agent-briefings.md). The earlier protected preview on runtime commit `21d12f8` passed database, authentication, v2 policy and Worker asset checks.

Updated 2026-12-03. This is a working prototype, not a declaration that the M0 acceptance gates or the V1 design are complete.

## Implemented experience

- Private solo bot series with a typed resource economy, visible construction, matched comparisons and durable Vercel Workflow execution; no additional human participants.

- Private authenticated access, user-owned worlds/models, and a server-configured admin email allowlist. The browser cannot assign itself an administrator role.
- A 500-event action log with factual decision diagnostics, filtering and JSON export; completion/stalls are explicit idle states with no fabricated Wait decisions or idle research.
- A deterministic server grid simulation with resources, depot, energy, hazards, contention, recovery, legal actions, and retained activity. Each initial property agent has an empty goal-policy table and zero training updates; historical neural artifacts remain archived.
- Property allocation across power, stamina, and resilience, with five supported leaf effects and two progression unlocks. Ingenuity cannot receive points yet.
- Server-derived entitlement and research ledgers; exact quote validation, durable respec receipts, competing-command protection, and next-turn activation. Energy, cargo, and ongoing recovery constraints are enforced.
- Player Agent editor and Progress screen, offline drafts, reward/build history, and 120-turn matched server comparisons whose rewards are discarded.
- One canonical property world per account, starting from the original untrained baseline; old teaching runs and models retained, with teaching/correction/upload routes retired.
- Admin creation of isolated 1-, 10-, or 100-agent tests; requested 1x/10x/100x pace; start, pause, resume, step, stop, rerun; hazard-cost and resource-regeneration configuration; saved run selection and measured aggregate outcomes.
- OpenAI world management in isolated admin tests: structured resource/hazard proposals, complete validation, atomic world/audit commits, logical-time scheduling, request/spend reservations, provider failure pauses, and admin controls. See [OpenAI implementation](openai-world-manager.md).
- Visible resource stock bars and depletion markers; click/tap/keyboard selection with overlapping-object choice; exact stock and replenishment inspection; data-driven type symbols, outlines, palette roles and an in-world type key. Current worlds still contain one generic material; this presentation update requires no migration or retraining.
- Neutral geometric world rendering through generic visual descriptors, selection/property inspection, map pan/zoom, object lookup, synthetic unfamiliar assemblies, responsive player/admin views, theme selection, and a standalone web-app manifest.

## Server execution boundary and hosting

The prototype uses the agreed Vercel and Neon stack: standard Next.js on Vercel Fluid Compute, Neon Postgres, and Neon Auth. Both application functions and database are in Frankfurt. All deployments require Vercel Authentication; the game additionally validates a Neon session. The old Sites deployment is superseded. `game/engine.ts` and `public/policy.mjs` are independent of the hosting adapter. There is no browser world simulation or advance-on-poll implementation.

For ordinary player and legacy OpenAI admin runs, a start command acquires a revision-checked run lease and registers server work with Next.js `after()`. A server task processes and persists turns for at most four minutes, then pauses with a visible reason; Resume starts another bounded session. Closing the viewer does not drive or cancel the job. A failed/expired lease is exposed as interrupted and can resume from the last persisted state. This is bounded prototype execution, not a durable queue or a continuous live-world service.

The game route sets a 300-second function limit, leaving time beyond the 240-second simulation budget for setup and checkpointing. The browser polls confirmed state; it never supplies the logical clock. CPU/provider limits can reduce achieved speed or interrupt a session. Achieved pace uses only timed automatic turns and elapsed execution, excluding manual demonstration turns. The UI distinguishes the requested multiplier from that measurement. The full six-hour 100x and fresh-AI 10x benchmark protocols remain unrun.

The former supervised trainer is no longer exposed. The new Worker learns a narrow goal-conditioned Q policy from isolated server experience; observed gameplay uses a frozen accepted checkpoint. Build comparisons use matched server snapshots and do not claim learned improvement.

## Validation performed

The 57 automated tests include resource stock/depletion/replenishment, extensible type descriptors and pointer-gesture selection regressions, alongside reliability regressions for the recorded boundary-and-Wait failure, progress-aware recovery, richer observations, terminal failed episodes, archived-policy migration, measured checkpoints and stale-source rejection. Collection and high-capacity repeating briefings each completed 12/12 validation and 12/12 additional untouched trials after practice. These remain narrow prototype results.

The briefing regressions also cover capacity and maturity, looping-policy recovery, empty-policy learning improvement, review/activation, OpenAI rejection/failure/locking, verified practice retries, forged policy rejection, owner/source isolation, migration, and comprehension respec compatibility. The 20-seed collection regression improved from 0/20 successes to 20/20; it is a narrow automated check, not a formal acceptance gate.

- All 57 tests, TypeScript checking and standard Next.js production bundling passed for the resource presentation update. Server rendering of the actual map and inspector also verified the empty marker, exact stock callout, accessible selection label and paused-state explanation. Interactive device QA remains outstanding.
- Protected Vercel deployments, with readiness and unauthenticated API checks.
- Generated Postgres migration applied and its Drizzle journal verified on the isolated Neon validation branch before production.
- Earlier hosted HTTP checks, before the allocation update, covered database readiness, synthetic account creation/session restoration, rejected spoofed headers, an untrained initial agent, persisted teaching, duplicate-command protection, admin denial, and a server run completing without polling. Sign-out, wrong-password rejection, sign-in, and saved-world restoration are checked through the auth API. These use a synthetic password account without sending mail; the email-code UI and email delivery still require a manual check.
- The original 32 automated engine/model/API/deployment tests remain, including seven allocation/progression tests, nine OpenAI boundary/lifecycle tests, and four deployment configuration/release tests. Provider fixtures verify bounded/atomic proposals, temporary hazard expiry, pause races, audit commits, error handling, and request/spending limits. Other coverage includes fresh initialization, 39-value observations, legal actions, gather/deposit accounting, hazard/recovery rules, deterministic batching with 100 agents, seeded resource contention, actual supervised learning, deterministic evaluation, synthetic descriptors, authentication/admin denial, owner isolation, origin validation, idempotent/stale commands, retired teaching/correction endpoints, server execution without polling, active-run pause, timed-turn accounting, interval activation, and malformed model rejection.
- API tests execute the generated Postgres migration and actual API/runner queries using PGlite. They cover rejected spoofed identity headers and verified-email admin membership. These tests do not establish hosted latency, throughput, or production reliability.
- Reference-device browser QA remains outstanding. Reference-phone, screen-reader, 200% text, rendering/frame-time, thermal, and five-person usability gates have not been run.

The acceptance matrix remains the authoritative test plan. No formal A01–A19 gate is reported passed solely because these narrower tests pass.

### Hosted OpenAI check

The protected Vercel preview passed database readiness, synthetic verified-admin sign-in, 100-agent test creation, settings persistence, and a real direct OpenAI evaluation using `gpt-6-luna`. The run advanced to turn 1 and persisted a `no_change` audit: all resources were fully stocked and agents had just spawned. The response used 4,334 input tokens and 162 output tokens; the audited evaluation took 12,789 ms including server handling. The $0.03 application reservation remains because direct OpenAI did not return a billed amount. This is one live integration check, not a throughput result or the formal fresh-AI benchmark. Temporary test administration was revoked afterward. The earlier Gateway failure was also verified to pause safely without changing the world. No external key is stored in this repository.

## Known limits and next work

| Area | Current boundary | Next work |
| --- | --- | --- |
| Background execution | Durable Workflow batches for bot series; explicit four-minute sessions for ordinary player and OpenAI admin runs | Full hosted disconnected-duration tests and extend durable execution to the other run types |
| Player development | Property allocation, versioned effects, earned points/research/unlocks, respec, and build comparisons implemented | Balance through playtests; broaden instruction/learning evaluation and device checks; implement invention effects |
| Accounts and deployment | One continuing player agent; private single-owner bot cohorts and isolated practice/test copies | Broader persistent-world transactions and backups; additional human players are deferred |
| World AI | OpenAI integration, bounded resource/hazard operations, admin configuration, audit, and failure/spend handling in isolated tests | Recorded replay controls, durable jobs, shared-world behavior, provider budget integration, repeated comparisons, and full M2 gate |
| Invention | Typed material processing, carrying frames and one fixed shared construction recipe in bot simulations | Component-based invention and learned construction; a fixed recipe is not an invention |
| Graphics fixtures | Basic unfamiliar/dense geometry display | Full R0–R2 workload manifests, separate relationship counts, device budgets, fallback fuzzing, and frame measurements |
| Accessibility | Semantic controls/object list, labels, keyboard map controls, dialog focus, reduced motion | Screen-reader and full WCAG audits; larger text and narrow-screen review |
| Data retention | Saved Neon runs/models/traces/allocation ledgers and legacy device-local checkpoints | Cleanup quotas, explicit retention/backup/deletion policies, and owner-controlled lesson sync |
| Comparisons | Bot series compare fixed builds across seeds with durable reports/replay; existing 120-turn build checks and 12-scenario practice validation remain | Recorded intervention schedules, fresh/recorded OpenAI economy comparisons, and formal benchmark reports |

Recovery has a base of ten subsequent turns without decisions, reduced by the recovery-rate property for newly started recoveries. Existing countdowns keep their original duration. Configuration edits apply to future decisions; a regeneration interval change schedules its next occurrence from the editing boundary plus the new interval. Resolve any interpretation differences against the behavior specification before freezing formal fixtures.

## Development and operations

Use Node.js 24+. Install the locked dependencies with `npm ci`, then run `npm run typecheck`, `npm test`, `npm run test:workflow`, and `npm run build`.

Copy `.env.example` to an ignored `.env.local`. Configure `DATABASE_URL` with a pooled Neon URL and `DATABASE_URL_UNPOOLED` with the direct URL. Generate the session cookie secret with `openssl rand -base64 32`. Supply the branch's `NEON_AUTH_BASE_URL`. Use `npm run db:generate` when changing the Drizzle schema and `npm run db:migrate` to apply versioned SQL. Test migrations on an isolated Neon branch before production. Production and preview use different Neon branches.

Vercel project: `first-spark` in team `jcschrod`, project ID `prj_DDH9GQQDBmltuLskF4kU1daN9Af6`. Neon project: `floral-sea-06978551`; production branch: `br-sparkling-moon-bhny5oxv`; validation/preview branch: `br-long-surf-bhanba3f`. No secrets belong in the repository. Manage shared credentials as GitHub repository secrets and branch-specific configuration as environment secrets/variables; the workflow syncs encrypted Vercel runtime copies. `DATABASE_URL_UNPOOLED` is used only by migration tooling, not runtime functions.

The initial Vercel deployment used source upload because the account's Vercel GitHub integration is not installed. The [GitHub environment deployment workflow](github-deployment.md) now performs verified manual preview and production deployments without that integration. Production workflow #5 waited for owner approval, then successfully deployed commit `0d9904582530b3b97abcc7072c37b3802442844d` on 2026-12-02. Follow-up checks confirmed Neon readiness, unauthenticated API rejection, and the sensitive OpenAI runtime key in production. Live generation was checked in preview; no paid generation was repeated against production. Keep Vercel Authentication enabled on every deployment.

Players sign in using an emailed code through Neon Auth. `FIRST_SPARK_ADMIN_EMAILS` is an explicit server-side allowlist; the session must have a verified matching email. Client headers cannot establish identity or admin privileges. API commands enforce same-origin requests, ownership, model validation, revision checks, and run leases. Sign-in email delivery uses Neon's shared service for this private prototype; email branding/delivery settings must be reviewed before a public launch.

No player profiles existed in the superseded database at migration time. Device-local lesson storage and policy artifacts retain their format; there is no trained starter model. World AI is off by default. Enabling it uses OpenAI through Gateway deployment authentication or a server-only `OPENAI_API_KEY`; provider account access and credits must be available. Existing hosting, database, and authentication variables are configured. See [OpenAI setup](openai-world-manager.md).

References: [Vercel function duration](https://vercel.com/docs/functions/configuring-functions/duration), [Neon Next.js authentication](https://neon.com/docs/auth/quick-start/nextjs-api-only), [Neon connection pooling](https://neon.com/docs/connect/connection-pooling).
