# Prototype plan

Status: proposed sequence, updated 2026-12-02. Nothing below is marked complete. This is a learning plan rather than a release schedule or a claim that the full design is feasible. The [V1 behavior specification](v1-specification.md) provides explicit design assumptions and the [acceptance matrix](acceptance-matrix.md) defines measurable gates.

## First playable target

M0 is the first playable learning experiment: one untrained agent, a bounded practice region, real browser training, and basic admin test controls. M1 completes the shared teaching loop with one agent per player, server deployment, persistence, and replay-to-teaching. M2 adds AI-developed conditions and is the proposed V1 pilot. These milestones map to Stages 1, 2–3, and 4 below.

The first complete experience is: teach the agent a useful behavior, deploy it alongside other agents, close the browser, return to its activity, and use a recorded mistake to improve the next model version.

Choose a deliberately small environment. A grid or simple spatial map with resources, a return point, and one recognizable hazard is a candidate. The final game's setting and visual style need not be decided to test this loop.

Admin control of AI world parameters and accelerated game playtesting are requirements. Introduce clock foundations and basic fast-playtest controls early, add isolated admin runs with persistence, and expose AI controls when world generation is implemented. Test scenarios and snapshots are the proposed starting points; live-world acceleration is deferred beyond this playtesting scope. See [administration and accelerated simulation](admin-and-simulation.md).

## Stage 1: demonstrate useful local learning

Build a practice environment and an initially untrained compact model that learns from demonstrations and corrections. Compare it with its own untrained baseline and earlier checkpoints. A scripted reference policy may be reported separately as a diagnostic; it must never act on behalf of the player's agent or supply hidden demonstrations.

Keep the simulation engine reusable and give it an explicit logical clock, independent of rendering and real-time scheduling. Provide a basic developer/admin playtest view with selectable pace, pause, agent inspection, and restart from the same scenario. This early tool tests the available gameplay; server-authorized shared admin runs follow in Stage 2.

Evidence to collect:

- Improvement on held-out scenarios, beyond the exact demonstration layout.
- Time, memory, responsiveness, and interruption recovery on representative iPhone and Android browsers.
- Whether a player can recognize a mistake and provide a correction that helps.
- Regression on previously learned tasks after a new lesson.
- Agreement between browser and proposed server inference.
- An admin can observe the resource-collection scenario at accelerated pace, pause to inspect an outcome, and rerun it after adjusting an available world parameter.

**Gate:** satisfy A01–A07 in the acceptance matrix, including held-out improvement, mobile training budgets, correction, and repeatable simulation. These numerical learning thresholds are proposed and must be frozen before measurement. If the gate fails, reduce task or model complexity and record any protocol revision before adding world scope.

## Stage 2: prove persistent participation

Add accounts, one agent per account, validated model versions, one active deployment, and a single region that progresses independently of connected clients.

Evidence to collect:

- The deployed model acts and produces recorded outcomes while its browser is closed.
- Candidate activation happens at a defined boundary without a duplicate agent.
- Retrying or overlapping a region job does not duplicate state changes or rewards.
- Restarting processing recovers stalled work without losing committed history.
- Restoring an older policy leaves inventory and progression intact.
- Two or more players' agents interact with the same authoritative resources.

**Gate:** a consistent shared world with an understandable reward record and no dependence on the player's open browser.

### Stage 2 admin milestone: configuration and accelerated simulation

Add authorized admin access, versioned world settings, consistent snapshots, and isolated simulation runs. AI parameter fields can be introduced with Stage 4 when they have real effects; this milestone establishes the configuration lifecycle and simulation controls.

Evidence to collect:

- Admin operations are authorized on the server; ordinary players cannot change settings or control runs.
- Configuration changes activate at a recorded turn boundary, with actor and before/after values retained.
- A snapshot run cannot modify live state, player progression, or rewards.
- Start, pause, resume, single-turn advance, and stop preserve committed state across retries and restarts.
- Normal and accelerated execution match at the same logical horizon for a fixed scenario with the same recorded inputs and execution environment.
- Requested and achieved speed, simulated duration, workload, cost, and stop reason are recorded.
- The admin can watch accelerated gameplay, inspect agents and events, change settings, and compare runs from the same initial state.

**M1 exit gate, after Stages 2 and 3:** use A08–A13 to demonstrate persistent participation, isolation, replay-to-teaching, and the confirmed 100x fixed-input target for 100 agents. The six-hour horizon and budget are proposed in the acceptance matrix; no speed multiplier is yet demonstrated. Fresh-AI performance and the recorded-AI repeat of A13 are separate Stage 4 gates.

## Stage 3: connect spectating to teaching

Add follow viewing, inspection, a small event history, replay, and saving a replay situation into practice.

Evidence to collect:

- The viewer reflects committed outcomes and communicates meaningful delay.
- Replays identify the model and rules that produced their events.
- Inspection exposes observed facts rather than invented model reasoning.
- A player can recognize an issue, teach an alternative, and see an improved deployment.
- Saving a training scenario does not reveal another player's hidden information or mutate history.

**Gate:** spectators can use what they see to make a useful training decision.

## Stage 4: add AI-developed conditions

Give a world AI regional state and history, plus a small structured development vocabulary. Candidate categories are resources, hazards, and cooperative opportunities.

Expose admin controls for the selected AI parameters, with units, valid ranges, activation versions, and change history. Compare candidate settings in accelerated runs from the same snapshot. Label fresh-generation, recorded-proposal, and AI-disabled modes explicitly.

Evidence to collect:

- Proposed developments respond to actual activity and change playable state.
- Stable observations and actions remain sufficient for agents to respond.
- Invalid, stale, or contradictory proposals are handled without corrupting the world.
- Accepted developments remain consistent across retries and replays.
- Periods without a new development are supported.
- Generation cost and cadence are measured for the whole region.
- Admin parameter changes affect actual proposal generation and enforced world limits, and stale configuration versions are handled explicitly.
- Accelerated fresh-AI runs preserve simulated development cadence and report throughput or budget limits without silently substituting another mode.
- Repeated fresh-AI runs separate generation variability from the effect of a configuration change; seeds alone are not treated as proof of repeatability.

**Gate:** satisfy A14–A16, including bounded playable developments, parameter comparison, and the confirmed 10x fresh-AI target for 100 agents. Players must be able to connect developments to world history and adapt through training; decorative narration alone does not meet the goal.

## Stage 5: construction and cooperation

Test a depot, a crossing, and a signal beacon, or an equivalently small set chosen with the environment. These are candidate teaching examples, not the complete building catalog.

Measure contribution accounting, useful specialization, material costs, ownership, maintenance, and the agent's ability to finish work after interruptions. Include a shared project involving different players' agents.

**Gate:** construction creates observable utility and cooperation without adding another independently controlled agent for a player.

## Stage 6: invention through components

Select a minimal set of interacting components and general rules. Provide assembly and testing actions, then evaluate on tasks that do not supply a solution blueprint.

Distinguish demonstration, imitation, recombination, and newly discovered behavior when reporting results. A discovery should be attributable to the agent's recorded experiments and reproducible by another agent under the same conditions.

Measure useful novelty, reproducibility, search cost, training time, and the player's ability to teach improved experimentation. Record failure as evidence; do not substitute a world-AI assertion of success for a functioning mechanism.

**Gate:** demonstrate at least one useful unprovided design within a stated budget before making invention a central progression promise. Support for arbitrary new rules or AI-written live code is deferred.

## Before expanding toward massive multiplayer

Load-test the demonstrated loop with progressively more deployed agents and spectators. Measure compute cost, database load, replay volume, fairness under contention, and degradation under failures.

Only then set a population target, add connected regions and travel, or change worker infrastructure. User count alone is not a sufficient measure; deployed-agent activity and simulation complexity determine much of the workload.

## Deferred decisions

The first prototype does not require unrestricted generated mechanics, a complete economy, PvP, monetization, a final art style, or a full research tree. These remain explicit open design decisions rather than implied commitments.

See [the decision record](decisions.md) for questions to resolve as evidence arrives.
