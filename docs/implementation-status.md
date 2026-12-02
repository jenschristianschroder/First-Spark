# M0 implementation status

Updated 2026-12-02. This is a working prototype, not a declaration that the M0 acceptance gates or the V1 design are complete.

## Implemented experience

- Private authenticated access, user-owned worlds/models, and a server-configured admin email allowlist. The browser cannot assign itself an administrator role.
- A deterministic server grid simulation with resources, depot, energy, hazards, contention, recovery, legal actions, and retained activity. Each initial player policy has newly randomized weights and zero teaching examples.
- Player demonstrations return server observations/action pairs. Up to 200 examples and the current training checkpoint are saved on the device; lessons can be exported.
- A real 39-input, 32-hidden-unit, eight-output neural network trains with cross-entropy gradient updates in a browser Web Worker. There is no pretrained policy or hidden task-solving fallback.
- Validated, immutable candidate uploads; server evaluation against the untrained baseline on ten matched, newly generated practice scenarios; selecting a candidate for subsequent practice decisions.
- Recorded server moments can create separate correction lessons without rewriting the source run.
- Admin creation of isolated 1-, 10-, or 100-agent tests; requested 1x/10x/100x pace; start, pause, resume, step, stop, rerun; hazard-cost and resource-regeneration configuration; saved run selection and measured aggregate outcomes.
- Neutral geometric world rendering through generic visual descriptors, selection/property inspection, map pan/zoom, object lookup, synthetic unfamiliar assemblies, responsive player/admin views, theme selection, and a standalone web-app manifest.

## Server execution boundary and hosting

The prototype is privately hosted with Sites using Vinext, Cloudflare Workers, and D1. Vercel/Neon remain the preferred longer-term stack in the architecture proposal. `game/engine.ts` and `public/policy.mjs` are independent of the hosting adapter. There is no browser world simulation and no advance-on-poll implementation.

A start command acquires a revision-checked run lease and registers server work with `waitUntil`. A server task processes and persists turns for at most 20 seconds, then pauses with a visible reason; Resume starts another bounded session. Closing the viewer does not drive or cancel the job. A failed/expired lease is exposed as interrupted and can resume from the last persisted state. This is bounded prototype execution, not a durable queue or a continuous live-world service.

The cap stays below the documented post-response Worker execution window. The browser polls confirmed state; it never supplies the logical clock. CPU/provider limits can reduce achieved speed or interrupt a session. Achieved pace uses only timed automatic turns and elapsed execution, excluding manual demonstration turns. The UI distinguishes the requested multiplier from that measurement. The full six-hour 100x and fresh-AI 10x benchmark protocols remain unrun.

Model training is explicitly local. Candidate gameplay evaluation is server-side. The ten-map evaluation is practice feedback, not the private 50-map/three-seed formal acceptance protocol. Its fixed nearby resource provides an easy first lesson; it is not evidence of broad generalization.

## Validation performed

- TypeScript checking and production bundling.
- Automated engine/model/API tests: fresh initialization, 39-value observations, legal actions, gather/deposit accounting, hazard/recovery rules, deterministic batching with 100 agents, seeded resource contention, actual supervised learning, deterministic evaluation, synthetic descriptors, authentication/admin denial, owner isolation, origin validation, idempotent/stale commands, correction forks, server execution without polling, active-run pause, timed-turn accounting, interval activation, and malformed model rejection.
- API tests use an in-memory SQLite adapter for the D1 interface. They verify behavior of the actual API/runner implementation, but do not establish hosted D1 latency, throughput, or production reliability.
- Local preview/browser QA was blocked by the unavailable managed preview relay. Reference-phone, screen-reader, 200% text, rendering/frame-time, thermal, and five-person usability gates have not been run.

The acceptance matrix remains the authoritative test plan. No formal A01–A19 gate is reported passed solely because these narrower tests pass.

## Known limits and next work

| Area | Current boundary | Next work |
| --- | --- | --- |
| Background execution | Explicit 20-second sessions with retained state and manual resume | Durable scheduled work with recovery and full disconnected-duration tests |
| Learning | Real local supervised training and ten-scenario practice feedback | Formal held-out improvement, regression, device time/memory, and usability gates |
| Accounts and deployment | One conceptual agent per account; isolated practice/test copies and selected practice policy | M1 persistent shared region, one live deployment, economic transactions, and backups |
| World AI | Disabled; supported world-rule parameters work | M2 validated fresh/recorded AI, parameter catalog, provider budgets, failure behavior, and repeated comparisons |
| Invention | Generic renderer and labeled synthetic geometry | Actual construction and invention gameplay in later stages |
| Graphics fixtures | Basic unfamiliar/dense geometry display | Full R0–R2 workload manifests, separate relationship counts, device budgets, fallback fuzzing, and frame measurements |
| Accessibility | Semantic controls/object list, labels, keyboard map controls, dialog focus, reduced motion | Screen-reader and full WCAG audits; larger text and narrow-screen review |
| Data retention | Saved D1 runs/models/traces and device-local lesson checkpoints | Cleanup quotas, explicit retention/backup/deletion policies, and owner-controlled lesson sync |
| Comparisons | Candidate/baseline evaluation and selectable saved run outcomes | Side-by-side matched run parameter comparison and benchmark reports |

Recovery currently means ten subsequent turns without decisions, followed by resumed action on the next turn. Configuration edits apply to future decisions; a regeneration interval change schedules its next occurrence from the editing boundary plus the new interval. Resolve any interpretation differences against the behavior specification before freezing formal fixtures.

## Development and operations

Use Node.js 24+. Install the locked dependencies with `npm ci`, then run `npm run typecheck`, `npm test`, and `npm run build`.

The tracked hosting manifest declares D1 binding `DB`. SQL migrations in `drizzle/` are applied by Sites publication. For a local preview, build once to create the Wrangler configuration, then apply each migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_overrated_white_tiger.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_worthless_shockwave.sql
npm run dev
```

Do not replay applied migrations. Local and hosted data are separate.

Set `FIRST_SPARK_ADMIN_EMAILS` through the hosting environment, not source control. For portable local development, the starter's simulated sign-in uses `seedy@sites.test`; a developer may explicitly allow that identity in an ignored `.dev.vars`. Hosted authentication is owned by the Sites gateway; `oai-authenticated-user-id` and `oai-authenticated-user-email` are trusted only behind that gateway. Do not expose the Worker directly on an untrusted host without replacing this authentication boundary. API commands enforce same-origin requests, ownership, explicit admin membership, model validation, revision checks, and run leases.

No external AI API key or paid AI generation is needed for this M0 build. Changing the Site audience does not grant application admin privileges.

Reference: [Cloudflare Worker duration limits](https://developers.cloudflare.com/workers/platform/limits/) (reviewed 2026-12-02).
