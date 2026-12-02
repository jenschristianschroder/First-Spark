# V1 behavior specification

**Player-loop revision (2026-12-02):** [Agent development](agent-development.md) supersedes demonstration/correction teaching and the one-upgrade progression proposal. Property allocation, earned points, unlockable sub-properties, and research-funded respec are the current direction. Existing teaching-specific fixtures describe the earlier prototype, not the revised acceptance contract. World hosting, simulation, privacy, and graphics requirements continue to apply.

Status: working design baseline, 2026-12-02. A first M0 implementation now exists; [implementation status](implementation-status.md) records coverage and limits. Formal acceptance benchmark results do not yet exist. The product owner confirmed untrained starting agents, server-side world simulation, and benchmark targets of 100x with fixed inputs and 10x with fresh world AI, initially for 100 agents. Other defaults below are reversible proposals for technical design, not additional confirmed product commitments.

This document defines observable behavior. Algorithms, tensor layouts, APIs, schemas, rendering implementation, and worker placement are technical-design outputs. The [UI and graphics specification](ui-design.md) supplies the proposed screens, extensible presentation contract, visual language, and client targets. The [acceptance matrix](acceptance-matrix.md) defines the evidence required before progressing.

## Milestones and scope

| Milestone | Required experience | Existing prototype stages |
| --- | --- | --- |
| M0: learning proof with server worlds | Start with an empty policy, allocate capabilities, review a briefing, learn from server practice on the device, and validate/adopt the candidate; provide authenticated admin controls to accelerate, pause, inspect, configure, and reset server runs | Stage 1 |
| M1: shared test loop | Two real players can teach, deploy one agent each, close the browser, return to recorded activity, and improve a model using a replay; add rewards, one capability upgrade, and isolated admin snapshot runs | Stages 2 and 3 |
| M2: V1 pilot | World AI changes playable conditions within admin limits; admins compare configurations with fresh AI and exercise the 100-agent workloads | Stage 4 |

M0 is the first playable experiment. M1 completes the shared teaching loop. M2 is the proposed V1 pilot and includes the established AI-developed-world direction. Basic observation and inspection are required in each applicable milestone. Cinematic cameras, highlight selection, public spectating, construction, open invention, trading, PvP, monetization, multiple regions, and a broader research tree remain later work.

## Execution boundary

| Location | Responsibility |
| --- | --- |
| Server | All world state transitions: live play, isolated practice, candidate gameplay evaluation, replay-derived practice worlds, and accelerated admin simulations; run agent policies, resolve actions, and record outcomes |
| Browser/device | Render server-confirmed state, send teaching/admin commands, collect permitted examples, optimize model weights, manage local training checkpoints, and upload candidate weights |

M0 includes minimal authenticated test access, candidate-weight validation, server-controlled run lifecycles, and retained run state/results. A browser tab does not supply the simulation clock or worker. Running automated server tests continue to their configured horizon, pause condition, or budget when the browser disconnects; interactive teaching worlds advance only through server-accepted commands or an explicitly started run. On reconnection the browser fetches the actual run status. Offline training can use saved examples, but the browser cannot generate new simulated experience offline.

## Earlier prototype learning contract (superseded player interface)

Every new player agent starts with freshly initialized model weights and no demonstrations, pretrained policy, copied player knowledge, or task-solving script. Action implementations and legal-action checks belong to the game engine; they do not teach a strategy. Seed initialization so an evaluation can reproduce its starting policy. Admin copies of explicitly selected checkpoints are test fixtures, not additional new player agents.

The **superseded M0 experiment** used demonstration plus correction. The player pauses an isolated server practice run, submits chosen actions, and records the server-supplied observation/action pairs. A correction forks the recorded state into a separate server practice run and adds examples without rewriting history. On-device training produces a candidate checkpoint; after upload and validation, server evaluation compares it with its own untrained baseline and previous checkpoint. M1 extends this workflow to persistent live-world events. D19 replaces this workflow with property allocation. Do not implement it as the new player interface; the implemented replacement is defined in [Agent briefings](agent-briefings.md), with broader acceptance still open.

Use a reactive policy initially: the current observation is its input, and one action is its output. Persistent recurrent policy memory is deferred; agent identity, inventory, energy, progression, and event history are game state. Learning changes weights only during explicit on-device training. Deployment, passing time, research purchases, and accelerated runs do not silently train weights.

| Observation | V1 meaning |
| --- | --- |
| Own state | Energy and maximum, cargo and capacity, current position, recovery status, and unlocked capability flags |
| Depot | Relative location and whether the agent is currently there |
| Resources | Relative locations and stock of the three nearest nonempty resource nodes; missing entries explicitly marked; equal distances ordered by stable node ID |
| Immediate surroundings | Boundary and hazard information for the four adjacent cells, and the number of agents on the current cell |
| Permitted actions | Legal-action mask derived from current state and capabilities |

V1 resource locations and terrain are public; there is no fog of war in this baseline. Nearest means Manhattan distance, not a supplied route. Other players' inventories, model weights, training examples, and private evaluation results are not observations. The teacher can inspect exactly which inputs the agent received. Technical design selects numeric encoding, padding, and normalization under a versioned contract.

The available actions are move north/east/south/west, gather, deposit, rest, and wait. Legal-action checks exclude movement outside the map, gathering without stock or cargo space, and depositing away from the depot or without cargo. They must not steer around hazards, select profitable targets, or replace a poor legal decision with a better one. Illegal output resolves as wait with an invalid-action event. Selection randomness and its seed must be recorded and held consistent when comparing policies.

## Initial game rules

These are deliberately small, proposed defaults. Controls in the parameter catalog may change at a recorded boundary; other rule values require a new scenario/rules version. Rule meanings stay stable for a benchmark version.

| Rule | Proposed behavior |
| --- | --- |
| Space | A bounded square grid; all cells are traversable; agents may share cells; no collision blocking or combat |
| Logical time | One turn represents one simulated second; normal pace targets one committed turn per wall-clock second; one simulated day is 86,400 turns |
| Actions | One selected action per active agent per turn; moving changes position by one orthogonal cell |
| Cargo | Base capacity 3 units; gather takes 1 unit from the current node; deposit transfers all carried units at the shared depot |
| Energy | Maximum 100; move, gather, and deposit cost 1; rest restores 5 up to the maximum; wait costs 0; no passive decay |
| Hazards | Entering a hazardous cell costs another 10 energy; there is no repeated standing damage |
| Recovery | Energy reaching zero clamps to zero, discards cargo as an accounted sink, and starts 10 inactive turns; the agent then returns to the depot with full energy; identity, credits, and model survive |
| Resources | Each node holds at most 20 units; starts full; regenerates 1 unit every 60 turns, capped at its maximum |
| Reward | A completed deposit earns 1 credit per delivered world-resource unit, once; practice and admin runs affect only their own ledgers |
| Property development | The former single cargo upgrade is superseded by attribute allocation and research-funded respec; exact effects and prices are specified in a new rules/catalog version before rollout |

Resolve a turn in this order: activate scheduled configuration/model changes and valid player commands; apply due world developments, regeneration, hazard expiry, and recovery completion; construct all observations from one snapshot; collect actions; resolve moves and their costs; resolve gather/deposit/rest/wait; apply exhaustion and commit events, rewards, and state. A newly placed hazard affects subsequent entry, including movement this turn, and causes no immediate damage to occupants. If movement exhausts an agent it cannot perform another action that turn. Depositing transfers cargo and awards credit before any resulting exhaustion.

For competing gathers, allocate available units using a seeded permutation of the eligible agent IDs for that node and turn. Insufficient stock produces a failed-gather event and still charges the action cost. The result must not depend on database enumeration or worker processing order. Reproduce the permutation from the run seed, turn, node, and sorted eligible IDs. This is a proposed fairness rule to evaluate, not a guarantee of equal outcomes.

The player controls teaching, candidate deployment, and the capability purchase. The agent controls its permitted world actions. Admins control test setup and world configuration. Model activation and purchases take effect at a turn boundary. Publishing requires compatibility and resource validation, but no minimum task score in V1; the interface shows the candidate comparison before deployment.

## Scenarios and admin playtesting

The M0 fixture is a server-run 12-by-12 grid with one depot, four resource nodes, four hazard cells, and one agent. Resources and hazards occupy distinct cells, neither occupies the depot, and hazards are outside Manhattan distance 2 of the depot. Use varied placements; retain a separate server evaluation set. Recovery and the depot ensure failures are recoverable.

The default performance fixture runs on server workers: one 32-by-32 region, one depot, 24 resource nodes, 16 hazard cells, and 100 test agents. Run for six simulated hours: 21,600 turns and 2,160,000 agent-turn opportunities. Use ten recorded model checkpoints with ten test copies of each, including an untrained checkpoint and a successfully trained checkpoint. Record checkpoint IDs, configuration, layout, and seeds. Successful runs retain the same population throughout; recovery temporarily prevents actions without removing agents.

The user-approved target rates are 100x for fixed-input execution and 10x with fresh AI. At the proposed one-second normal clock and six-hour horizon, these correspond to at most 216 seconds and 2,160 seconds of wall time respectively. These are acceptance targets, not measured capability or commitments from the hosting stack.

Admin controls cover scenario/snapshot selection, model cohort selection, permitted parameter changes, requested pace or maximum pace, run-until logical time, pause, resume, single-turn advance, reset, and result comparison. Requested and achieved pace, simulated time, AI mode, intervention mode, and stop reason are visible. A normal spectator pauses playback; an admin test pause stops that isolated run at a committed boundary.

Each run has an explicit intervention mode:

| Mode | What it establishes |
| --- | --- |
| Fixed policies, no player commands | Agent behavior, resource pressure, and runtime performance under the selected checkpoints; not the progression of players who keep teaching |
| Recorded player interventions | Scheduled deployment of existing, actually trained checkpoints and scheduled capability-purchase requests; useful for controlled progression comparisons |
| Manual admin intervention | An exploratory playtest; record every change, and do not present it as a matched automated benchmark |

An intervention script includes turn, target agent, command, and referenced checkpoint where applicable. Normal capability and spending checks still apply; an unaffordable purchase records failure. A recorded deployment must not claim that training happened during the run. Faster-than-real-time human teaching and synthetic learning gains are outside V1. Performance gates use fixed policies and no player interventions; a separate progression scenario tests purchase and deployment schedules.

## AI world operations and parameter catalog

M2 initially permits three operation types: adjust one resource node's stock by a bounded integer delta, place a temporary hazard patch on eligible cells, or remove an existing hazard patch. A validated no-change response is also allowed. The server simulation owns the resulting stock, energy effects, and expiry; the browser renders the confirmed state. World AI cannot create new rules, agent actions, model knowledge, credits, or research unlocks.

| Parameter | Proposed default and valid range | Effect and scope |
| --- | --- | --- |
| World direction | `balanced`; enum `balanced`, `exploration`, `cooperation` | AI guidance only, world-wide; may select no change when an objective has no useful supported development |
| AI evaluation interval | 600 turns; integer 60–3,600 | Hard cadence in simulation time |
| Development allowance | 1 operation per evaluation; integer 0–3 | Hard limit; zero permits only no change |
| Resource delta limit | 5 units per operation; integer 1–20 | Hard absolute bound; resulting node stock must remain between 0 and 20 |
| Hazard patch size | At most 4 cells; integer 1–8 | Hard per-operation limit; excludes resource nodes and cells within Manhattan distance 2 of the depot |
| Hazard coverage | At most 10% of map cells; integer 0–20% | Hard world-wide ceiling, including initial and generated hazards; round allowed cell count down |
| Generated hazard duration | 600 turns; integer 60–3,600 | Expires automatically in logical time; initial scenario hazards persist |
| Hazard entry cost | 10 energy; integer 0–25 | Hard gameplay value applied on entry |
| Resource regeneration interval | 60 turns; integer 10–600 | Hard gameplay value; each regeneration adds 1 unit |
| AI request timeout | 30 wall-clock seconds; integer 5–60 | Operating limit, independent of simulation speed |
| Run spending ceiling | USD 5 per run, proposed | Combined measured/estimated compute and AI cost ceiling; not a price estimate or authorization to provision paid services |

All these controls are world-wide in V1. Region overrides are deferred. Activate changes atomically at a turn boundary and record their version. Interval changes schedule their next occurrence at activation turn plus the new interval; they do not retroactively create missed events. Existing generated hazards keep their recorded expiry. A new coverage cap below current coverage is invalid; reject it rather than silently deleting hazards. Other changes affect future action resolution and proposals.

The configured AI model and instruction version are selected from supported presets and recorded with the run; concrete providers and presets are technical-design choices. Instruction edits cannot override hard validation. Stock adjustments obey the resource bounds; hazard cells must be distinct and eligible, and removing a patch does not remove other patches or initial hazards. Bound total operations and costs across the entire response.

For a fresh-AI run, generate at each due logical boundary using its state and active configuration; hold logical advancement while awaiting the result, without holding database locks. Apply a valid proposal or no-change response before that turn's observations. A timeout or rejected response records an explicit failed evaluation with no world change. Ordinary execution may continue from that recorded outcome; admin tests pause on such failures by default and can retry a future evaluation or end the run. A run with a failed evaluation cannot pass the nominal fresh-AI benchmark. Do not silently switch to recorded or disabled AI to meet a speed target.

In M1 the fixed-input benchmark uses a fixed scenario with world AI explicitly disabled. In M2 repeat it with recorded AI proposals and acceptance outcomes from its matched 1x baseline, under the same configuration. Report the two fixed-input variants separately. If a recorded input's preconditions no longer hold, stop the equivalence comparison as a mismatch. Fresh-AI parameter comparisons use repeated runs and report variation; shared seeds alone do not make generation deterministic.

## Persistence, visibility, and recovery baseline

For M1, deployed agents continue while browsers are closed. There is no inactivity retirement or earnings cap in the bounded pilot. An outage freezes logical time; resume from the last committed turn without wall-clock catch-up rewards. Admin test quotas and spending ceilings limit test runs separately from live player entitlements.

Players access their own models, teaching data, private inspections, and deployment history. Public terrain and agent positions may be shown in the shared region; model weights and other agents' detailed inventory/energy are not public. Server-authorized admins can manage configuration and isolated test runs. Admin privileges are assigned explicitly, never obtained through an agent or client-side claim. Account-provider and privilege-provisioning implementation belongs in technical design.

Keep permitted teaching examples and training checkpoints locally in M0 with resumable saves. Server practice/evaluation state, uploaded candidate artifacts, traces, and results are retained on the server so execution and inspection do not depend on the tab remaining open. M1 adds owner-controlled backup of teaching data and persistent live deployments. Proposed retention is 14 days for world replays, seven days for test snapshots and detailed test events, and 30 days for test summaries. Retain active and five recent model versions plus any versions needed by retained runs/replays. Do not delete referenced checkpoints early. Deletion or expiry must leave clear unavailable-history indicators.

V1 uses one observation/action schema. The cargo upgrade changes a value within that schema. Incompatible future policy uploads are rejected explicitly; existing compatible deployments continue. Adding new schema fields, recurrent memory, and migrating old policies are later design work rather than silent changes to the pilot.

## Decision ownership and readiness

The product owner is the user; engineering owns implementation choices and measurements, and the prototype/playtest lead owns fixtures and evaluation. These are responsibility roles, not assumed assignments to additional people.

| Decision group | Status | Decision owner | Resolve or revisit by |
| --- | --- | --- | --- |
| Untrained initial policy | Confirmed by product owner | Product owner | Fixed input to M0 design |
| Server-side world simulation, including practice/evaluation and accelerated testing | Confirmed by product owner | Product owner | Fixed input to M0 design |
| 100x fixed-input and 10x fresh-AI targets for 100 agents | Confirmed benchmark targets; feasibility unmeasured | Product owner; engineering measures | Fixed input to benchmark design |
| Simple graphics that scale, support future inventions without a fixed graphical catalog, and a native app feel | Confirmed direction; cartoonish presentation rejected | Product owner | Fixed input to UI and technical design |
| Screens, neutral top-down presentation, design tokens, visual descriptors, and client rendering targets | Proposed UI baseline | Product owner; engineering and playtest lead validate | M0 design and device/mockup review; extend for M1/M2 |
| Milestones, teaching workflow, observations, and game rules | Proposed V1 baseline | Product owner | Review in M0 technical design; revise explicitly before implementation if needed |
| Learning thresholds, test devices, and evaluation fixtures | Proposed acceptance baseline | Product owner and playtest lead | Freeze before M0 evaluation |
| Rewards, upgrade, visibility, retention, and outage behavior | Proposed pilot baseline | Product owner | Before M1 persistence/API design is finalized |
| AI vocabulary, parameter limits, failure behavior, and run ceiling | Proposed baseline | Product owner; engineering validates enforceability | Before M2 implementation or paid runs |
| Model architecture, libraries, storage, authentication, and worker layout | Technical-design outputs | Engineering | At the relevant milestone design |

The attribute editor, entitlement ledger, and respec contract can proceed from the revised specification. The old manual-example learning protocol must be replaced before a new learning implementation or acceptance claim. Evidence gates control expansion; neither documentation nor a selected numerical target proves feasibility. Record any changed baseline in the decision log and affected acceptance rows before measuring it.
