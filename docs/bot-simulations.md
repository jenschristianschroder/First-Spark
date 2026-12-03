# Solo bot simulation prototype

Implemented direction, 2026-12-03. The owner is the only human player during this validation stage. All other participants are simulated bots. No additional accounts, invitations or public multiplayer rollout are required. The owner's original agent, inventory, policy and progression remain separate from experiment copies.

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
| Trial horizon | 100–21,600 one-second logical turns |
| Requested pace | 1×, 10× or 100×, with achieved pace reported separately |
| Series budget | 1–120 minutes of active wall-clock time, including orchestration waits; pause time is excluded |
| Work ceiling | 20 million agent-turns per series; up to 100 retained series per owner |
| World parameters | Hazard entry cost 0–25 and fiber replenishment interval 10–600 turns |
| Optional mechanics | Carrying frames and shared field station can be disabled for comparisons |
| World AI | Disabled in these reproducible experiments; the existing separate admin tests retain OpenAI controls |

Settings and the source agent snapshot are immutable after creation. Change settings by creating another series. Replay creates a new isolated run with the selected original seed, bot build and source snapshot; it does not restore or modify live player history. Export includes versions, settings, source revision, policy version/update count, individual results and sampled time series.

## Resource and construction rules

| Item | Source | Use and depletion |
| --- | --- | --- |
| Fiber | Renewable deposits, initially 20 each | Replenishes by one at the configured interval, capped at 20; consumed by alloy processing, frames, construction and upkeep |
| Ore | Finite deposits, initially 20 each | Never regenerates; processing consumes two per alloy |
| Alloy | A Process action at the depot consumes two ore and one fiber | Used by frames and construction; there is no free alloy generation |
| Carrying frame | A Make frame action at the depot consumes one alloy and two fiber | Adds two cargo slots for 100 successful gathers; expiring it preserves already carried cargo |
| Field station | Agents collect supplies at the depot, carry them to the project, and contribute | Costs eight fiber, four alloy and twelve work actions; rest within four Manhattan tiles restores ten energy instead of five |
| Station upkeep | One shared-depot fiber per 120 turns after completion | If unavailable, the benefit stops; it resumes after supplies become available and upkeep is paid |

Inventory and shared storage retain material types. Processing, crafting, withdrawing and contributing are separate legal actions, resolved through the same engine as movement/gathering. Shared transactions recheck remaining supplies when concurrent intents resolve. Carrying supplies back to the depot does not mint another delivery reward. Energy exhaustion accounts for lost cargo. Per-material ledgers reconcile initial deposits plus regeneration/production against remaining deposits, carried inventory, shared storage, project materials, consumed inputs and losses.

Resource inspection distinguishes renewable depletion from permanently exhausted ore. The existing generic renderer displays fiber and ore identities, typed depot inventory, bot controller/build/status, carrying-frame durability, and field-station materials, work and benefit.

## Reference participants

All reference bots start with the same 20-point entitlement, allocated only to initially available physical properties. Profiles spend carrying/reserve/tolerance points as follows: balanced 7/7/6, power 10/5/5, stamina 5/10/5, resilience 5/5/10. Mixed cohorts cycle through these profiles. Roles cycle through generalist, gatherer, gatherer, processor and builder.

Controllers use visible world state and explicit heuristics: retain a selected resource target until it is depleted or cargo is deposited; maintain an energy reserve; gather missing supplies; process alloy; transport construction supplies; contribute work; and make frames when project material requirements permit it. Roles are preferences, with gathering fallback when inputs are unavailable. This is a reference capability baseline. It does not model hidden information, negotiation or human decisions.

Test progression uses the existing server reward rules, plus a once-per-agent field-station contribution grant of two points and six research. Newly earned points remain unspent; there is no automatic respec or simulated player learning. Reports therefore measure fixed-build outcomes, reward rates and time until the minimum three-research respec is affordable. Spark copies preserve their source entitlement and prior grants; rewards are reported as deltas.

## Durable execution and isolation

`workflow@5.8.2` orchestrates bounded server batches. Each batch reads the owner-scoped run from Neon, verifies its execution token and sequence, advances at most 1,000 turns within the requested pace, and atomically saves against the expected revision. Repeated delivery of an already committed batch cannot repeat its turns or outcomes. Pause/Stop invalidate the token, so an in-flight worker cannot commit over the command. SDK retries resume from the committed database state.

Workflow histories are bounded to 100 batch attempts before continuing in a new workflow. Deterministic start-hook tokens suppress duplicate starts of each segment. Only run identifiers, the owner identifier, execution token and sequence cross workflow boundaries; game state and reports stay in Neon. Workflow internal routes use SDK authentication and bypass the application's login redirect; game APIs still require the verified admin session and ownership checks.

The current deployment must expose Vercel system environment variables and OIDC so Workflow selects its managed Vercel backend. No new application secret or database schema migration is needed. GitHub remains the secret source; production remains behind the owner's approval gate. Ordinary player and older OpenAI admin runs still use their existing four-minute runner; this milestone adds durable orchestration specifically for bot experiments.

## Measurement and remaining scope

Reports include delivery totals/distribution, idle fraction, recoveries, resource sources/sinks, equipment, station completion/uptime, contributors and agents with no useful contribution, earned points/research, first delivery, first affordable respec, and optional Spark outcomes. A deterministic replay signature compares final state; it is a diagnostic checksum, not a cryptographic proof.

Automated coverage includes 1/10/100-participant resource accounting and completed construction, concurrent processing/contribution limits, finite versus renewable depletion, unchanged source agents, seeded replay across different batch sizes, private API authorization, duplicate requests, durable retries, pause/resume and budget stopping. Record final check/deployment evidence in `implementation-status.md`.

The next experiments remain: formal six-hour performance gates, stronger weak-agent/starvation scenarios, scheduled allocation/respec interventions, learning new resource/construction actions, recorded/fresh OpenAI comparisons for this economy, and a small component-based invention experiment. A fixed field-station recipe is construction, not an agent invention. Human playtests with other people are explicitly deferred; the owner can assess readability and decisions while bots supply the population.
