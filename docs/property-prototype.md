# Property allocation prototype

Implemented 2026-12-02. This is the first playable slice of [agent development](agent-development.md). Balance values are deliberately provisional and versioned in `game/development.ts`; they are implementation choices, not a claim that the user approved final game balance.

## Player experience

World, Agent, and Progress replace the earlier teaching workflow. The agent editor offers exact number entry and plus/minus controls, expandable property families, rolled-up totals, current/draft effects, a visible shared budget, offline device drafts, and a server-quoted review before commitment. A native modal traps focus and restores it when dismissed. Pending builds display their effective turn; controls cannot queue a second build before activation.

The first build and additions from unspent points cost no research. Removing any committed point costs **2 research plus 1 per removed point**. Moving between sibling properties is a respec. Unspent points are allowed. Increasing maximum energy does not refill current energy; lowering it clamps the current value. Capacity cannot be reduced below current cargo. Existing recovery countdowns continue unchanged.

| Property | Sub-property | Effect per point | Cap | Unlock |
| --- | --- | --- | --- | --- |
| Cognition | Comprehension | +24 briefing characters; extra condition per 3 points and objective per 5, subject to caps | 10 | Start |
| Power | Carrying strength | +1 capacity through ten points; diminishing gains afterward; base 3 | 10, +5 per five mastery stages | Start |
| Stamina | Energy reserve | +10 energy through ten points; diminishing gains afterward; base 100 | 10, +5 per five mastery stages | Start |
| Stamina | Energy efficiency | −0.05 energy per move, gather, or deposit; base 1 | 10 | 60 useful work actions |
| Resilience | Hazard tolerance | −1 hazard entry energy, minimum 0 | 10 | Start |
| Resilience | Recovery rate | −1 recovery turn; base 10, minimum 2 | 8 | 150 useful work actions |

Ingenuity is shown as future work with no investment control. Experimentation, inventions, perception, and cooperation need real simulator mechanics before becoming spendable properties. Properties never select an action or install a trained policy. Reducing comprehension is blocked while an active/pending briefing exceeds the proposed capacity.

## Progress and research

Each account has one canonical property world, `development:<user-id>`, initialized with its original untrained baseline and **20 unspent points**. Existing teaching runs and model artifacts are retained. No old run is overwritten and no repeated visit resets the canonical point budget. This remains an isolated prototype world, not the future persistent multiplayer region.

| Milestone | Attribute points | Research |
| --- | ---: | ---: |
| 30 useful work actions | 2 | 6 |
| Visit 8 distinct locations | 2 | 4 |
| 60 useful work actions | 2 | 4 |
| Deliver 3 resources | 3 | 6 |
| Visit 24 distinct locations | 2 | 4 |
| 150 useful work actions | 2 | 6 |
| Deliver 15 resources | 3 | 8 |

Milestones pay once per world. Every 100 useful work actions adds **5 research**. Wait/rest and repeated travel do not count. Recurring field mastery grants further points and research; every 300 eligible deployed turns, a balance below three research is topped up only to three for a one-point respec. Previously earned rewards are preserved. [Continuing progression](lifetime-progression.md) defines the exact formulas, eligibility, compaction and migration. Historical bot lab v1 retains its original activity-based rewards. Unlocks do not independently grant points. The Progress screen shows milestones, unlock conditions, reward receipts, research spent, and build history. Point and research balances are derived from the server ledger, never accepted from the client.

## Server and storage contract

`Agent.development` is persisted inside the existing Neon `runs.state` JSON text. It contains the catalog version, allocation, grants, unlocks, research spend, active revision, pending build, idempotent receipts, and cumulative progression metrics. No SQL migration or new environment variable is needed. The entire state is updated with the existing owner-and-revision compare-and-swap SQL statement: research debit, pending activation, receipt, and world state succeed together or none persist. Grant IDs and model weights are server-owned. Client state only supplies a requested allocation.

- `POST /runs/:id/build-quote`: validates paused world revision, catalog, available points, unlocks, caps, cargo, and research; returns exact effects, cost, and next activation turn.
- `POST /runs/:id/build`: recomputes the quote, verifies its version and price, and records one pending build and research debit. Reusing a successful request ID returns its receipt even after other commands; reusing it for a different payload fails. Stale competing commands do not spend research.
- `POST /runs/:id/compare`: runs both builds for 120 turns from copies of the same current world and policy. Current cargo/recovery and available entitlement are retained; no fresh world-AI calls occur. Test progress is discarded and the source row is never updated. These are physical-capability comparisons, not a learning evaluation.
- `POST /runs` creates a sandbox copy from an owned source. Build and progression snapshots carry over to test agents, with rewards and future edits isolated. Fresh worlds reset world activity counters while cumulative development metrics remain in the copy. Pending builds must activate before copying.

At the next server turn, pending allocation, capacity, energy clamp, build revision, and activation receipt are persisted together with the turn. Edits require a paused world, including while a world-AI job is in flight. The normal revision and lease checks arbitrate pause/start/build races.

Rules use `spark-grid-v5`; catalog uses `spark-properties-v2`. V1 allocations and receipts migrate additively with zero comprehension, preserving balances. Migrated worlds pause for a briefing; unknown catalogs are rejected. Existing runs without development retain their original capability behavior. Recent build receipts and reward entries are bounded to 256, with archived reward totals and monotonic revisions; a future persistent world needs a normalized ledger, retention, migration/refund tooling, and long-run load validation.

## Admin testing and OpenAI

The admin can create 1/10/100-agent copies with the source build and progression, then run the existing accelerated server controls. Editing a test build changes Spark (the first agent) in that copy; create another multi-agent copy to seed all agents from the edited build. The canonical player world cannot receive admin world-parameter edits or accelerated runner pace. Saved tests have their own ledgers and never award the canonical agent.

OpenAI remains the server world manager. Its version-2 snapshot includes deduplicated capability sets so it can interpret energy and cargo with the actual property effects, without receiving build ledgers, research balances, policy weights, or identity details. Existing operation limits and audits remain intact. The 100× fixed-input / 10× fresh-AI targets for 100 agents remain unproven benchmark targets.

## Learning boundary

The demonstration UI, correction forks, and legacy model-upload/evaluation routes remain retired. The [briefing revision](agent-briefings.md) adds a zero-initialized Q policy, genuine Worker training from server experience, and policy adoption without live rewards. Existing neural artifacts remain archived. Properties change capabilities and instruction capacity; they do not grant trained behavior. OpenAI can interpret instructions but does not select agent actions.

## Verification

Automated coverage includes budget and unlock validation, every property’s physical effect, energy/cargo/recovery constraints, exactly-once rewards, durable build retries, competing edits, unaffordable and forged quotes, ownership, persistence, matched comparisons, sandbox isolation, and deterministic 100-agent batching with progression. It also retains server execution, OpenAI job races/budgets, and deployment-gate checks. TypeScript and production bundling are required before deployment. These checks do not establish reference-device accessibility, learning improvement, or the six-hour performance targets.


## Preview release evidence

[Preview workflow #6](https://github.com/jenschristianschroder/First-Spark/actions/runs/46861782437) passed all 32 tests, TypeScript, production bundling, protected health, and alias release for feature commit `b4d76e2b3b16b697122047e461b5d6bca9240100`. Deployment `dpl_AZhMX2Tp3BTswsgR1gX8XUGo3yUd` is READY at the [stable preview](https://first-spark-preview-jcschrod.vercel.app). Follow-up checks returned health `ready` and HTTP 401 for unauthenticated gameplay. Browser inspection confirmed the new title, World/Agent/Progress navigation, and working sign-in entry screen. An authenticated browser playthrough remains outstanding; it requires the player’s game sign-in. The subsequent review-dialog accessibility label is a presentation-only follow-up. Production retains the owner’s required approval gate.


## Approved production release

The final code revision `6e0b8a6b2938a3b53f4701e8d0dfba64a8bd84e5` passed [preview workflow #7](https://github.com/jenschristianschroder/First-Spark/actions/runs/46862771717) and [production workflow #8](https://github.com/jenschristianschroder/First-Spark/actions/runs/46862889971). GitHub recorded `jenschristianschroder` approving the production environment before the deploy job ran. Production deployment `dpl_EkcEMdpxJNmT39h5yfyxdTxgs7gV` is READY and serves [First Spark](https://first-spark-jcschrod.vercel.app); preview deployment `dpl_53bLfuCiXeQKJ9QY9LL92woV17GQ` serves the same code. Both workflows passed all 32 tests. Follow-up production checks returned HTTP 200 with health `ready` and HTTP 401 for unauthenticated gameplay. No SQL migration, additional environment variables, or paid OpenAI evaluation was needed. Authenticated browser playthrough and reference-device testing remain outstanding.
