# Prototype plan

**Solo validation milestone (2026-12-03):** the owner remains the only human player. Use private bot populations for mechanics and population testing; defer recruiting other players. The implemented next slice is [Bot simulations](bot-simulations.md): durable experiments, matched seeds/builds, a three-material economy, equipment and one shared construction project. Reference bots are explicitly scripted; optional Spark uses its saved player policy. Invention and fresh-AI economy comparisons remain separate next experiments.

**Player-loop revision (2026-12-02):** [Agent development](agent-development.md) supersedes demonstration/correction teaching and the one-upgrade progression proposal. Property allocation, earned points, unlockable sub-properties, and research-funded respec are the current direction. Existing teaching-specific fixtures describe the earlier prototype, not the revised acceptance contract. World hosting, simulation, privacy, and graphics requirements continue to apply.

Status: proposed sequence, updated 2026-12-02. A first M0 implementation is available; no full stage gate below is marked complete. See [implementation status](implementation-status.md) for the implemented subset and remaining evidence. This is a learning plan rather than a release schedule or a claim that the full design is feasible. The [V1 behavior specification](v1-specification.md) provides explicit design assumptions and the [acceptance matrix](acceptance-matrix.md) defines measurable gates.

## Revised next prototype

Follow [Agent development](agent-development.md#implementation-sequence-and-open-design-work): version supported attribute effects, replace the teaching UI with allocation, add server-owned point/research ledgers and atomic respec, and compare builds in isolated simulations. Investigate local learning without player examples as a separate feasibility task. Preserve an untrained start and do not label stat changes as trained knowledge.

The stage descriptions below retain the earlier milestone history. Stage 1's demonstration trainer and Stage 3's replay-to-teaching flow are superseded; their example-count gates are not requirements for the replacement interface. Shared simulation, isolation, world AI, and graphics work remain relevant.

## First playable target

M0 is the first playable learning experiment: one untrained agent in a bounded server practice world, real on-device model training, server-side candidate evaluation, and authenticated admin run controls. M1 completes the persistent shared teaching loop with one live agent per player, live-world deployment, and replay-to-teaching. M2 adds AI-developed conditions and is the proposed V1 pilot. These milestones map to Stages 1, 2–3, and 4 below.

The first complete experience is: teach the agent a useful behavior, deploy it alongside other agents, close the browser, return to its activity, and use a recorded mistake to improve the next model version.

Choose a deliberately small environment. A grid or simple spatial map with resources, a return point, and one recognizable hazard is a candidate. The [UI and graphics specification](ui-design.md) provides the proposed neutral, abstract presentation, native app interactions, and extensible display contract. The final setting and palette need not be settled to test the loop.

Admin control of AI world parameters and accelerated game playtesting are requirements. Introduce clock foundations and basic fast-playtest controls early, add isolated admin runs with persistence, and expose AI controls when world generation is implemented. Test scenarios and snapshots are the proposed starting points; live-world acceleration is deferred beyond this playtesting scope. See [administration and accelerated simulation](admin-and-simulation.md).

## Stage 1: demonstrate on-device learning with server worlds

The current [briefing prototype](agent-briefings.md) implements an empty goal-conditioned Q policy, OpenAI interpretation of bounded goals, server-generated practice experience, Worker learning, and verified policy adoption. Extend evaluation against matched empty baselines across broader tasks and devices. The historical manual-example protocol is superseded. A scripted reference policy may be reported separately as a diagnostic; it must never act on behalf of the player's agent or supply hidden demonstrations.

Keep the server simulation engine reusable and give it an explicit logical clock, independent of browser rendering and real-time scheduling. M0 includes authenticated test access, authorization of run controls, candidate-weight validation, retained run state/results, and bounded server workers. Provide a browser playtest view with selectable server pace, pause, agent inspection, and restart from the same scenario. Stage 2 extends this server foundation to persistent shared play; it does not introduce server simulation for the first time.

Evidence to collect:

- Improvement on held-out scenarios, beyond the exact demonstration layout.
- Time, memory, responsiveness, and interruption recovery on representative iPhone and Android browsers.
- Whether a player can recognize a mistake and provide a correction that helps.
- Regression on previously learned tasks after a new lesson.
- Agreement between browser model computation and server policy inference on matched observations; all gameplay evaluation remains on the server.
- Server-run execution and result retrieval remain independent of an open browser or client rendering rate.
- An admin can observe the resource-collection scenario at accelerated pace, pause to inspect an outcome, and rerun it after adjusting an available world parameter.
- Navigation, inspection, teaching states, failure recovery, and accessible operation pass the applicable M0 UI checks.
- Unfamiliar entity kinds and clearly labeled synthetic assemblies can be displayed and inspected through generic descriptors, with bounded fallbacks and measured R0–R2 rendering performance.

**Gate:** satisfy A01–A07 and A17–A19 in the acceptance matrix, including held-out improvement, mobile training budgets, correction, repeatable server simulation, the execution boundary, and UI/graphics behavior. These numerical learning thresholds are proposed and must be frozen before measurement. If the gate fails, reduce task or model complexity and record any protocol revision before adding world scope.

## Stage 2: prove persistent participation

Extend the M0 server foundation with durable player accounts, one live agent per account, retained model-version history, one active live deployment, and a shared region that progresses independently of connected clients.

Evidence to collect:

- The deployed model acts and produces recorded outcomes while its browser is closed.
- Candidate activation happens at a defined boundary without a duplicate agent.
- Retrying or overlapping a region job does not duplicate state changes or rewards.
- Restarting processing recovers stalled work without losing committed history.
- Restoring an older policy leaves inventory and progression intact.
- Two or more players' agents interact with the same authoritative resources.

**Gate:** a consistent shared world with an understandable reward record and no dependence on the player's open browser.

### Stage 2 admin milestone: configuration and accelerated simulation

Extend existing authorized admin access and isolated server runs with versioned live-world settings, consistent persistent-world snapshots, configuration history, and larger test cohorts. AI parameter fields can be introduced with Stage 4 when they have real effects.

Evidence to collect:

- Admin operations are authorized on the server; ordinary players cannot change settings or control runs.
- Configuration changes activate at a recorded turn boundary, with actor and before/after values retained.
- A snapshot run cannot modify live state, player progression, or rewards.
- Start, pause, resume, single-turn advance, and stop preserve committed state across retries and restarts.
- Normal and accelerated execution match at the same logical horizon for a fixed scenario with the same recorded inputs and execution environment.
- Requested and achieved speed, simulated duration, workload, cost, and stop reason are recorded.
- The admin can watch accelerated gameplay, inspect agents and events, change settings, and compare runs from the same initial state.

**M1 exit gate, after Stages 2 and 3:** use A08–A13 to demonstrate persistent participation, isolation, replay-to-teaching, and the confirmed 100x fixed-input target for 100 agents. The six-hour horizon and budget are proposed in the acceptance matrix; no speed multiplier is yet demonstrated. Extend A18 to deployment, live activity, replay, and snapshot tests. Fresh-AI performance and the recorded-AI repeat of A13 are separate Stage 4 gates.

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

**Gate:** satisfy A14–A16 and the M2 extension of A18, including bounded playable developments, parameter comparison, usable AI controls, and the confirmed 10x fresh-AI target for 100 agents. Players must be able to connect developments to world history and adapt through training; decorative narration alone does not meet the goal.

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
