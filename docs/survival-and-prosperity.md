# Survival, security and prosperity

**Successor design (2026-12-04):** the next world model introduces [private homes, unknown terrain and research-gated memory](exploration-memory-research.md). Lab v3 below still provides shared storage, global map information and initial outcome memory. It is not evidence that the successor features are implemented.

Implemented prototype milestone, 2026-12-03. The enduring motivation is **survive and prosper**. Gathering, construction, experiments and cooperation are ways to improve a situation, not a mandatory sequence or an endgame checklist. A secure agent is allowed to conserve resources and rest.

This release adds an isolated **Survive and prosper** mode to Bot simulations (`spark-lab-v3`, `spark-economy-v3`, `spark-needs-v1`). The owner remains the only human tester. Historical baseline v1 and persistent reference-bot v2 remain selectable and replayable under their previous behavior. Existing series are never converted. Spark's live world, allocation, briefing and learned policy are unchanged.

## What the bots can decide

Bots compare supported short plans according to three drives:

| Drive | Desired condition | Possible means |
| --- | --- | --- |
| Survival | Sufficient energy and physical condition; recoverable exposure | Rest, return to safety, maintain condition |
| Security | Reliable access to maintenance supplies and recovery | Replenish bounded shared reserves, support a field station, conserve supplies |
| Prosperity | Lower future effort and wear; useful capabilities | Process demanded alloy, make a justified carrying frame, test material improvements |

There is no delivery quota, prescribed building order or reward for an unlimited stockpile. Fiber demand targets two repairs per participant plus outstanding station materials. Ore demand comes from alloy needed for available improvements, observed carrying demand and the station. Concurrent trips may overshoot a target by carried loads; the next decisions stop gathering when demand is met. Materials at the depot are communal and serially accounted. These reports do not establish individual wealth, private ownership, trade or allocation fairness.

The controller is a transparent **utility planner with outcome memory**, not an OpenAI brain or a fully learned policy. It has authored drives, supported actions, recipe effects and known-map navigation. It starts with zero observed plan outcomes, zero learned values and no material improvements. It does not start with learned success strategies. Existing reference-bot build profiles still determine the same 20-point initial capabilities. Optional investing/adaptive build reviews retain their existing explicit simulator behavior and respec prices; they are separate from the new plan memory.

A real player still starts with an empty learned policy. The current player briefing schema and eight-action learning interface cannot express maintenance, material experiments or construction. This mode therefore rejects `includeSpark`, rather than secretly replacing that policy with the planner. Introducing these drives into Spark requires a versioned observation/action interface, practice scenarios and player-reviewed briefing semantics in a later milestone. OpenAI remains responsible for the separately implemented world manager and briefing interpretation; it does not generate these bot decisions. Fresh world AI remains disabled for reproducibility.

## Observe, choose, act, evaluate

Each bot retains its current short plan, the situation at its start, alternatives considered, per-plan outcome estimates and up to 24 recent completed attempts (with only the latest conservation-only entry, so inactivity cannot erase useful decisions). It chooses from recovery, maintenance, fiber/ore provisioning, alloy processing, a frame, station contribution, a material trial and conserving resources.

Current energy, condition, shared supplies, recipe availability, property effects, full-load evidence and known resource positions determine useful choices. Past measured return adjusts utility; an uncertainty bonus allows untried feasible plans to compete. Immediate survival can interrupt another plan. A failed opportunity has a 30-turn cooldown, and an incomplete attempt is reconsidered after 160 turns. Idle plans reassess at least every 30 turns and wake sooner when needs change. Plans retain cargo-return intent rather than oscillating between adjacent resources.

The outcome evaluator records the participant's actual energy/condition change, credited deliveries up to the initial shortage, processing, contributions and improvements. It does not credit other agents' deliveries as its own success. A completed plan and a positive measured return are distinct. Memory uses a bounded moving estimate (at most a 20-attempt weighting window), while cumulative attempt/success counters persist. Recent history is bounded independently of elapsed world time. JSON checkpoints retain the plan, memory, costs and histories; stepping, batching and replay produce the same result.

The current planner can inspect the whole known simulation map and shared depot. This is a deliberate bot-test capability, not a claim of learned perception or the player's future visibility contract. Movement is authored Manhattan navigation with hazard-aware immediate steps. Partial visibility, richer route search, hypotheses about unknown mechanisms and transferable design discovery remain future work.

## Physical mechanics and costs

All values below are provisional engine constants for this experiment mode.

| Mechanic | Accounted cost | Actual effect |
| --- | --- | --- |
| Wear | 0.006 condition per simulated turn, plus 0.015 when working | Condition remains between 0 and 100; lower condition increases action energy cost by up to 50% |
| Hazard entry | Additional condition loss of `0.03 × max(0, hazard cost − property protection)` | Gives protection a physical consequence as well as existing energy cost |
| Maintenance at an empty-cargo depot | 2 fiber; normal action energy | Restores 40 condition, capped at 100; available only at condition ≤70 |
| Insulation trial | 2 fiber, 1 alloy, 4 research; normal action energy | Each of four improvements reduces condition wear by another 10 percentage points, to 40% total |
| Transport trial | 2 fiber, 1 alloy, 4 research; normal action energy | Each of four improvements reduces normal action energy by another 3 percentage points, to 12% total; hazard surcharge is unchanged |
| Safe refuge | Time resting at the depot | Gradually restores condition only up to 40; preserves a path out of poverty, not full effectiveness |
| Carrying frame | Existing 2 fiber + 1 alloy | Existing +2 cargo for 100 successful gathers, justified by observed full loads |
| Field station | Existing 8 fiber + 4 alloy + 12 work; 1 fiber per 120 turns | Existing doubled nearby energy recovery |

Experiments are deterministic trials of two **supported material techniques**, not emergent inventions or generated physical laws. Every accepted trial produces a measurable improvement under the server rules. Technique levels are bounded at four each; the next capability space is intentionally not simulated by endless cost inflation. The two techniques are a small test of purposeful investment and material use, not a complete years-long content system. General component-based invention remains the design direction in [World AI and invention](world-and-invention.md).

All costs revalidate at transaction time. Experiments, frames and alloy processing preserve a shared reserve of two fiber per participant. Per-turn economic application rotates the participant order to avoid a permanent first-identifier spending advantage. This does not guarantee fair distribution in every scarce scenario. Material conservation includes all maintenance, experiments, production, construction, upkeep, cargo and losses. Experiment research spending is included in the normal research balance and reported separately from respec spending. Maintenance and experiments themselves do not issue attribute points or research, preventing a direct spend/reward loop.

Condition advances only with simulated turns. There is no wall-clock login penalty, permanent death or deletion of identity. Energy exhaustion still causes temporary recovery. Safe refuge plus renewable fiber provide a recovery path; this needs stress testing under every future environmental mechanic. Pausing stops all simulated change.

## What the owner can inspect

Open **Bot simulations → New series → Survive and prosper** (the new-series default). Start with ten bots, mixed builds, seeds 42–44 and one simulated day; use 100 participants to test resource contention. Select any bot in the map or object list.

The inspector shows condition, current drive and plan, the concrete reason, alternatives, material improvements, experience totals and recent measured outcomes. These are factual planner records, not fabricated inner thoughts. Exports include per-bot plan estimates and the four latest retained outcomes for each completed trial. Live responses show eight retained outcomes per bot and aggregate completed-trial results (`detail: summary`); full exports contain participant detail (`detail: full`). Needs-based series are capped at 12 trials to keep these reports within a bounded response budget.

Reports retain delivery, conservation, progression and recovery measures, and add:

- Mean/minimum condition and vulnerable time (condition below 30 or temporary recovery).
- Secure time: condition at least 65%, energy at least 25%, and shared fiber at least two per participant.
- Deliberate rest/wait while secure enough to conserve supplies, separately from shortage waiting. These are decision-context measures and differ from the original raw Wait fraction.
- Repairs and experiments, their exact material/research costs, plan attempts/completions and time spent pursuing each drive.
- A sampled timeline of condition, secure participants and improvements.

Higher collection or lower waiting is no longer sufficient evidence of better behavior. Compare wellbeing, material efficiency, failure recovery and build differences across matching scenarios. A prosperous steady state can have high deliberate rest. Human judgement is still required: do decisions make sense, do capabilities change the experience, and are meaningful new opportunities available over longer play?

## Compatibility and validation

No database migration, new secrets or provider calls are required. The new state is versioned inside each isolated Neon run. The same durable Vercel Workflow runner and ownership/admin checks apply. Production approval remains unchanged.

Automated tests cover empty initialization and Spark isolation, changing motivations, atomic costs and research, bounded improvement effects, zero-resource recovery without farming, deterministic serialized replay, material conservation under 1/10/100 participants, API ownership and versioned exports. `scripts/check-needs-world.mjs` exercises longer matched-seed cohorts and validates conservation, entitlement, research deductions, bounded histories and source preservation at every checkpoint. Release measurements are recorded in [Implementation status](implementation-status.md).
