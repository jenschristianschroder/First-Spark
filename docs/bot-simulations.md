# Solo bot simulation prototype

**New milestone (2026-12-03):** new series default to **Survive and prosper**, an isolated needs-based planner with condition, maintenance, material experiments and observable outcome memory. Historical baseline and persistent reference worlds remain available. See [the exact mechanics, inspection and compatibility contract](survival-and-prosperity.md).

Implemented direction, 2026-12-03. The owner is the only human player during this validation stage. All other participants are simulated bots. No additional accounts, invitations or public multiplayer rollout are required. The owner's original agent, inventory, policy and progression remain separate from experiment copies.

## Current experiment modes

The default is now **Persistent world**, with ongoing mastery, useful-work research, new ore discoveries and optional bot investment/respec decisions. **Historical baseline** retains lab v1 rewards and controller for earlier reports and replays. [Continuing progression](lifetime-progression.md) specifies the exact rules and the years-long design direction. Neither mode claims to validate years of human engagement.

## What this milestone validates

The Bot simulations workspace creates private, admin-owned server experiments. A series runs the same seeds with selected bot build profiles, records completed-trial reports and can replay a trial from its frozen starting configuration. It exercises resource scarcity, property effects, processing, carrying equipment, construction, upkeep and contribution distribution.

These are mechanics experiments. Reference bots are explicitly scripted test controllers, not pretrained player agents or evidence that an agent learned to construct or invent. Optional Spark participation copies the owner's actual build, briefing and frozen goal policy. Its supported actions remain movement, gather, deposit, rest and wait; it receives no construction skill or scripted decision fallback. New player agents still start untrained. Local learning remains separate and world simulation remains entirely server-side.

## Setup and controls

Open **Bot simulations** in the sidebar, or use **Open bot simulations** in Admin studio on a phone. Create a series, then Start. The series progresses with the browser closed. Pause, Step, Stop, saved-series selection, per-object inspection, report export and replay are available.

| Setting | Contract |
| --- | --- |
| Population | 1, 10 or 100 total agents; Spark, when included, occupies one slot |
| Seeds | 1–20 distinct nonnegative integer seeds; the UI generates consecutive seeds |
| Builds | Up to four of mixed, balanced, power, stamina, resilience; every seed is paired with every selected build |
| World | Fixed 24 × 24 map, allowing population tests to expose contention; balanced, scarce-deposit or hazard-lane scenarios |
| Trial horizon | Persistent: 100–31,536,000 one-second turns; baseline: 100–21,600 |
| Requested pace | 1×, 10×, 100× or, for persistent mode, as fast as the server permits; achieved pace is separate |
| Series budget | Initially 1–120 minutes of active wall-clock time including orchestration waits; add ten minutes while paused, up to 24 cumulative hours; pause time is excluded |
| Work ceiling | Persistent: 50 million agent-turns; baseline: 20 million; up to 100 retained series per owner |
| World parameters | Hazard entry cost 0–25, fiber replenishment every 10–600 turns; persistent ore prospecting every 60–86,400 turns |
| Bot development | Fixed, invest earned points, or invest and pay for adaptive respecs; baseline always fixed |
| Optional mechanics | Carrying frames and shared field station can be disabled for comparisons |
| World AI | Disabled in these reproducible experiments; the existing separate admin tests retain OpenAI controls |

Mechanics settings and the source agent snapshot are immutable after creation. Added server-time budget is recorded separately and resumes the saved checkpoint. Change settings by creating another series. Replay creates a new isolated run with the selected original seed, bot build and source snapshot; it does not restore or modify live player history. Export includes versions, settings, source revision, policy version/update count, individual results and sampled time series. Final/partial status, export time, completed/total trials, population and frames/Spark settings are explicit. Saved series include descriptive names and a short identifier. A copied Spark that already had three research is reported separately from newly affordable respecs; persistent research earned is gross grants before spending.

## Resource and construction rules

| Item | Source | Use and depletion |
| --- | --- | --- |
| Fiber | Renewable deposits, initially 20 each | Replenishes by one at the configured interval, capped at 20; consumed by alloy processing, frames, construction and upkeep |
| Ore | Finite deposits, initially 20 each | Each node never refills; persistent mode periodically discovers a new 20-unit ore deposit in an exhausted slot. Processing consumes two per alloy |
| Alloy | A Process action at the depot consumes two ore and one fiber | Used by frames and construction; there is no free alloy generation |
| Carrying frame | A Make frame action at the depot consumes one alloy and two fiber | Adds two cargo slots for 100 successful gathers; expiring it preserves already carried cargo |
| Field station | Agents collect supplies at the depot, carry them to the project, and contribute | Costs eight fiber, four alloy and twelve work actions; rest within four Manhattan tiles restores ten energy instead of five |
| Station upkeep | One shared-depot fiber per 120 turns after completion | If unavailable, the benefit stops; it resumes after supplies become available and upkeep is paid |

Inventory and shared storage retain material types. Processing, crafting, withdrawing and contributing are separate legal actions, resolved through the same engine as movement/gathering. Shared transactions recheck remaining supplies when concurrent intents resolve. Carrying supplies back to the depot does not mint another delivery reward. Energy exhaustion accounts for lost cargo. Per-material ledgers reconcile initial deposits plus regeneration/discoveries/production against remaining deposits, carried inventory, shared storage, project materials, consumed inputs and losses.

Resource inspection distinguishes renewable depletion from permanently exhausted ore. The existing generic renderer displays fiber and ore identities, typed depot inventory, bot controller/build/status, carrying-frame durability, and field-station materials, work and benefit.

## Reference participants

All reference bots start with the same 20-point entitlement, allocated only to initially available physical properties. Profiles spend carrying/reserve/tolerance points as follows: balanced 7/7/6, power 10/5/5, stamina 5/10/5, resilience 5/5/10. Mixed cohorts cycle through these profiles. Roles cycle through generalist, gatherer, gatherer, processor and builder.

Controllers use visible world state and explicit heuristics: retain a selected resource target until it is depleted or cargo is deposited; maintain an energy reserve; gather missing supplies; process alloy; transport construction supplies; contribute work; and, in persistent mode, make frames only after full-load evidence and sufficient remaining work justify their capacity. Alloy processing is limited to actual frame/project demand and revalidated under contention; original baseline behavior is retained. Roles are preferences, with gathering fallback when inputs are unavailable. This is a reference capability baseline. It does not model hidden information, negotiation or human decisions.

Baseline progression uses the archived activity-based reward rules and keeps earned points unspent. Persistent mode uses verified useful work and recurring mastery; opt-in bot build reviews spend earned points and pay ordinary research costs for respecs. Construction retains a once-per-agent grant of two points and six research. No reference bot model learns. Spark copies preserve their source entitlement and prior grants, keep a fixed build/policy, and report new rewards as deltas. See the [development and equipment heuristics](lifetime-progression.md) for their assumptions and limits.

## Durable execution and isolation

`workflow@5.8.2` orchestrates bounded server batches. Each batch reads the owner-scoped run from Neon, verifies its execution token and sequence, advances at most 1,000 turns within the requested pace (without deliberate sleeps for unlimited pace), and atomically saves against the expected revision. Repeated delivery of an already committed batch cannot repeat its turns or outcomes. Pause/Stop invalidate the token, so an in-flight worker cannot commit over the command. SDK retries resume from the committed database state.

Workflow histories are bounded to 100 batch attempts before continuing in a new workflow. Deterministic start-hook tokens suppress duplicate starts of each segment. Only run identifiers, the owner identifier, execution token and sequence cross workflow boundaries; game state and reports stay in Neon. Workflow internal routes use SDK authentication and bypass the application's login redirect; game APIs still require the verified admin session and ownership checks.

The current deployment must expose Vercel system environment variables and OIDC so Workflow selects its managed Vercel backend. No new application secret or database schema migration is needed. GitHub remains the secret source; production remains behind the owner's approval gate. Ordinary player and older OpenAI admin runs still use their existing four-minute runner; this milestone adds durable orchestration specifically for bot experiments.

## Measurement and remaining scope

Reports include delivery totals/distribution, idle fraction, recoveries, resource sources/sinks, equipment and frame use, discovered deposits, useful/scarcity actions, actual build changes/respec spend, mastery and unspent points, station completion/uptime, contributors and agents with no useful contribution, earned points/research, first delivery, first affordable respec, and optional Spark outcomes. A deterministic replay signature compares final state; it is a diagnostic checksum, not a cryptographic proof.

Automated coverage includes 1/10/100-participant resource accounting and completed construction, concurrent processing/contribution limits, finite versus renewable depletion, unchanged source agents, seeded replay across different batch sizes, private API authorization, duplicate requests, durable retries, pause/resume and budget stopping. Record final check/deployment evidence in `implementation-status.md`.

The next experiments remain: formal six-hour performance gates, stronger weak-agent/starvation scenarios, richer scheduled interventions and adaptive strategies beyond the initial heuristics, learning new resource/construction actions, recorded/fresh OpenAI comparisons for this economy, and a small component-based invention experiment. A fixed field-station recipe is construction, not an agent invention. Human playtests with other people are explicitly deferred; the owner can assess readability and decisions while bots supply the population.
