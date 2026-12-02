# V1 acceptance matrix

**Revised contract:** property allocation replaces demonstrations/corrections; see [Agent development](agent-development.md). A02–A04 and the historical learning protocol below are superseded. The implemented narrow learner is specified in [Agent briefings](agent-briefings.md); its automated regression is not a replacement formal gate. A20–A25 cover the proposed allocation/progression contract. No old teaching result establishes the revised player loop.

Status: proposed measurement plan, 2026-12-02. All formal gate rows remain **not run**; narrower automated implementation checks are recorded separately in [implementation status](implementation-status.md). Starting untrained, server-side world simulation, and the 100x/10x targets for 100 agents are confirmed requirements; other numerical thresholds are proposed. This plan does not report test results.

The [V1 behavior specification](v1-specification.md) defines the rules, clocks, roles, and simulation fixtures. The [UI and graphics specification](ui-design.md) defines screens, visual fixtures, and detailed UI checks. Freeze the fixture manifest, model versions, training budget, configuration, and evaluation protocol before a measured run. Revise targets visibly if evidence requires a change; preserve failed results.

## Evidence and gate ownership

Each result records test ID, source revision, configuration and model hashes, seeds, device/runtime versions, scenario and intervention mode, start/end logical time, wall time, outcome, and linked events. Include failed and interrupted runs. Engineering produces reproducible results; the playtest lead records human observations; the product owner decides scope or target revisions.

| ID | Gate | Acceptance condition | Evidence owner |
| --- | --- | --- | --- |
| A01 | M0: untrained start | A new player policy has an empty goal-policy table and zero updates; no pretrained weights, copied examples, or strategic fallback acts on its behalf. Repeat an initialization seed to reproduce its baseline | Engineering |
| A02 | Superseded: manual-example learning | On each of three initialization seeds, after at most 200 player-provided action examples and 60 seconds of on-device training, upload the candidate and achieve at least 80% success across 50 held-out server-run maps, improving at least 30 percentage points over that seed's untrained policy | Playtest lead and engineering |
| A03 | Superseded: correction and retention | After one additional correction lesson within the same 200-example total and 60-second cumulative training budget, improve success on the corrected scenario family by at least 20 percentage points and lose at most 10 points on the prior task family | Playtest lead and engineering |
| A04 | Superseded: manual-trainer mobile use | Run A02's training on an iPhone 13 with Safari and a Pixel 7 with Chrome as proposed reference devices; evaluate both uploaded candidates on the server and record device/server builds. On-device training lasts at most 60 seconds and local UI input-to-feedback p95 stays at or below 200 ms during training; measure server-confirmation delay separately | Engineering |
| A05 | Revised prototype: interruption | Preserve saved build drafts across navigation/restart. Duplicate, disconnected, and stale apply/respec requests cannot lose entitlement, double-charge research, or falsely report activation | Engineering |
| A06 | Revised prototype: allocation comprehension | At least four of five first-time playtesters allocate a build, explain one trade-off, and locate the research cost of a respec within five minutes. Numerical threshold remains proposed; report a small pilot, not a population-wide finding | Playtest lead |
| A07 | M0: game rules and pace | Fixed-seed 1x and accelerated server runs reach equal canonical gameplay state and event sequences at the same logical horizon; normalize run IDs and exclude wall-time metrics/operational diagnostics. Include resource contention using test copies, hazard entry, recovery, and a rate-change boundary | Engineering |
| A08 | M1: persistent participation | Two real accounts deploy one agent each, close both clients for 15 minutes while service is healthy, and return to server-recorded activity. Model replacement produces no extra live agent or rewind of world state | Engineering |
| A09 | M1: exactly-once outcomes | Inject duplicate and overlapping jobs and interruptions before/after commit. Each turn, deposit reward, purchase, and model activation is committed at most once; processing resumes without losing committed history | Engineering |
| A10 | M1: replay to build comparison | Inspect an authorized event, compare a changed build in an isolated scenario, and commit an eligible allocation/respec. Original history stays unchanged and another player's private information remains unavailable | Playtest lead and engineering |
| A11 | M1: admin control and isolation | Verify player-denied/admin-allowed operations, parameter validation, recorded activation boundaries, pause/resume/reset/single-step, and immutable source snapshots. Test worlds never mutate live inventory, rewards, deployments, or configuration | Engineering |
| A12 | M1: recorded progression | Script unique point grants, an unlock, valid/invalid allocations, and affordable/unaffordable respecs. Match normal timing/entitlement/payment rules and prohibit rewards leaking from tests or fabricated player choices | Engineering |
| A13 | M1: fixed-input performance; repeat in M2 | For three fixed-seed runs of the 100-agent, six-simulated-hour fixture, each completes in at most 216 wall-clock seconds (at least 100x); preserve A07 equivalence and stay within the approved run ceiling. Use AI-disabled scenarios in M1 and repeat with recorded AI inputs in M2 | Engineering |
| A14 | M2: AI boundaries | Exercise valid changes, no change, out-of-range values, excess operations, stale configuration, invalid references, timeout, and conflicting admin changes. Apply only valid bounded effects and record every acceptance/rejection/failure | Engineering |
| A15 | M2: fresh-AI performance | For three runs of the 100-agent, six-hour fixture, each completes in at most 2,160 wall-clock seconds (at least 10x), with every due AI evaluation receiving a valid fresh response or explicit generated no-change; no failed evaluations, substituted responses, or skipped due calls; remain within the approved run ceiling | Engineering |
| A16 | M2: parameter comparison | Compare baseline and one changed parameter using three paired starting scenarios and fresh generation. Report delivered units, credits, idle fraction, recovery count, resource stock, accepted developments, and runtime/cost variation; the admin can identify which configuration produced each outcome | Playtest lead and engineering |
| A17 | Server execution boundary | All world transitions and candidate/build gameplay comparisons run on server workers. Close the browser during an automated run and recover its recorded state. Local drafts, frame rate, and claimed rewards cannot mutate live entitlement or authoritative world state | Engineering |
| A18 | M0: app interaction; extend in M1/M2 | Pass applicable UI01–UI08 checks for navigation, adaptive layouts, inspection, property allocation, admin controls, recovery, privacy, and accessibility. Extend the same checks to live deployments/replay in M1 and AI settings/comparison in M2; integrate comprehension observations into A06 | Playtest lead and engineering |
| A19 | M0: extensible graphics baseline | Pass UI09–UI12 using generic descriptors, unfamiliar entity kinds, compatibility fallbacks, faithful detail changes, and R0–R2 client fixtures. Synthetic assemblies test presentation only; keep measured client rendering separate from A13/A15 server throughput | Engineering |
| A20 | Point conservation | Validate nonnegative integer investments, caps, unlocks, and `assigned + unspent = initial + earned`; each child point is counted once, and parent totals reconcile. Reject manipulated client totals | Engineering |
| A21 | Exactly-once respec | Concurrent/duplicate/stale commands cannot double-spend research or activate conflicting builds. Verify free drafts/new-point assignment, research-charged reductions, no-op/cancel behavior, and atomic payment/build records | Engineering |
| A22 | Reward and unlock integrity | Grant points/research once per qualifying server event, preserve entitlement through respec, and distinguish an unlocked choice from awarded points. Replays, offline edits, and admin/test runs cannot mint live rewards | Engineering |
| A23 | Real property effects | Each investable property changes a documented supported mechanic; compare fixed-policy builds on matched scenarios. No ineffective paid properties, hidden skill installation, or claim that attribute changes establish learned behavior | Engineering and playtest lead |
| A24 | Respec state boundaries | Apply at one recorded turn boundary; preserve identity/history, never refill energy by toggling builds, reject capacity below carried load, and retain an active recovery's recorded rules | Engineering |
| A25 | Extensible allocation UI | Add a supported catalog property/child without bespoke artwork; reconcile totals, explain locked choices and exact respec cost, and complete allocation using keyboard/screen reader and numeric controls | Engineering and playtest lead |

## Historical learning protocol (superseded)

A learning episode runs on the server for at most 300 logical turns. Success means depositing at least three units without entering recovery. Use the same server episode definition and matched world seeds for the uploaded untrained policy and candidate. Hold action-selection rules constant and retain any action-randomness seeds.

The player may generate up to 200 labeled observation/action pairs by submitting actions in server practice scenarios; this includes corrections. The permitted examples are then used for on-device model training. Partition the teaching budget into an initial lesson and a later correction lesson for A03. Count all on-device training calls within the 60-second budget, excluding the player's time entering examples, uploads, and server evaluation; report those times separately and include them in A06's end-to-end loop. Do not supply hidden scripted demonstrations or evaluate a different checkpoint from the one measured.

The gate's held-out maps and scoring are separate from practice feedback and unavailable to the training workflow. Define the prior-task and correction families before training and reserve 50 maps for each family used by A03. Select a correction family with initial success at or below 60%, using separate training-family examples to teach it; an already-solved family cannot establish corrective learning. After correction, require at least 80% success on that family as well as A03's gain and retention limits. Record every seed's results rather than only the best model.

Report CPU/accelerator backend, model size, training time, and thermal or interruption observations for each training device. Report server policy-inference latency, candidate upload time, queue delay, and evaluation time separately. Proposed device memory target: peak model/training tensor allocation below 128 MiB; also report whole-page memory where instrumentation permits. Tensor allocation is not total browser memory or server simulation memory. If a target is impractical, revise the budget or task explicitly and rerun under a new protocol version.

## Simulation benchmark protocol

All benchmark turns, policy decisions, world updates, and outcome records run on the server. The normal clock is one simulated second per logical turn. For the six-hour fixture:

| Quantity | Value |
| --- | --- |
| Logical turns | 21,600 |
| Agents maintained in the world | 100 |
| Agent-turn opportunities, including recovery turns | 2,160,000 |
| Fixed-input elapsed-time ceiling | 216 seconds = 3 minutes 36 seconds |
| Fresh-AI elapsed-time ceiling | 2,160 seconds = 36 minutes |
| Default AI evaluations in M2 fresh/recorded mode | 36, due at turns 600, 1,200, ..., 21,600; zero in the explicitly AI-disabled M1 variant |

Prepare the matched fixed-input baseline before timing the accelerated comparison: use the AI-disabled fixed scenario in M1, and retain the baseline's AI proposals/outcomes for the recorded-input variant in M2. Separate fixture preparation, model loading, and snapshot creation from execution, but report their times. Timed execution starts when the run is released to its worker and ends after the final committed turn; include queue delay, persistence, generation waits, and retries. Runtime-only microbenchmarks may be reported separately and do not satisfy A13/A15.

Keep one admin viewer connected, showing committed progress at least once per wall-clock second while the run advances. Measure viewer delay; proposed p95 target is two seconds or less. This is an admin inspection target, not a claim that every accelerated turn is rendered. Record actual deployment configuration, provider quotas, run concurrency, and cost-accounting method. Initial performance gates run one test at a time; a later pilot capacity test must include simultaneous live work and admin runs before promising shared capacity.

Use the same recorded cohort for matched performance runs. The seed affects initial conditions and engine randomness; it does not guarantee identical fresh AI outputs. For fresh comparisons report all three runs, including their distribution and failure reasons. Passing three runs is an initial acceptance gate, not evidence of large-scale reliability.

The proposed USD 5 ceiling is a budget boundary, not a forecast of current hosting or model prices. No paid run starts until its operating budget and provider pricing are configured. If metered cost is delayed, enforce a conservative reservation based on configured rates and usage limits and label the reported cost as estimated. A run stopped for budget, timeout, or integrity reasons is incomplete and does not pass a throughput gate.

## Historical milestone sequence and remaining evidence

The manual-example steps below are superseded by the implementation sequence in [Agent development](agent-development.md). Use A20–A25 for the new property system and the briefing specification for current behavior; define broader task/device acceptance separately.

1. Design M0's server world-simulation contract, authenticated practice/run APIs, candidate upload validation, server evaluation, example capture, on-device model trainer, checkpoints, and browser inspection against A01–A07 and A17–A19. Record numerical browser/server model-inference tolerance, then verify matched model outputs on fixed observations; gameplay outcomes are always evaluated on the server.
2. Run M0 gates before expanding its existing server execution and retained run state into persistent multiplayer. Design M1 durable identity, state transactions, live deployments, events, replay, and extended admin isolation against A08–A13, including backup/retention policies from the V1 specification. Extend A18 to the M1 flows.
3. Use measured inference and turn costs to design M2 generation scheduling and its resource limits, then execute A14–A16, extend A18 to M2, and repeat A13 with recorded AI inputs. Keep achieved performance and cost separate from target values.

Revised attribute UI, progression, and server accounting can proceed from the new specification. Replace the historical manual-example learning protocol and freeze its thresholds before designing or measuring the new trainer. Device availability, acceptance thresholds other than the confirmed speed/population targets, operating budget, and later pilot policies remain reviewable product assumptions. There is no implementation, feasibility, or release approval implied by this matrix.

## Briefing acceptance work still open

Automated regression evidence is in [Agent briefings](agent-briefings.md). Before formal acceptance, freeze a broader suite across collection, exploration, rest/avoidance, ordered objectives, fallback, multiple maps, and several initialization/training seeds. Measure initial and learned policies with identical scaffolding. Include altered resource/depot positions, obstacles, depletion, and goal changes; report failures as well as successes. Separately measure Worker interruption/resume, phone responsiveness and thermal behavior, interpretation accuracy/refusal rates, and whether players understand capacity and stalled states. Do not reuse the narrow 20-seed collection regression as the formal holdout suite.
