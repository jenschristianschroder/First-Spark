# Administration and accelerated simulation

**Solo bot experiments (2026-12-03):** [Bot simulations](bot-simulations.md) adds private 1/10/100-participant series, immutable seed/build comparisons, typed materials, shared construction, saved reports and durable Vercel Workflow execution. The owner is the only human participant; other participants are reference bots. The existing OpenAI tests remain separate from this deterministic economy experiment.

**Property-development revision:** [Agent development](agent-development.md) replaces player demonstrations/corrections. Revised test snapshots include catalog/build versions, point entitlement, research, unlocks, and pending activations. Recorded interventions may allocate earned points or request research-funded respec under normal player rules; admin runs never grant live rewards. Freeze a new fixture version when attribute effects change simulation rules.

Status: requirements and proposed design, updated 2026-12-02. An M0 admin console, bounded server runner, and initial OpenAI world manager are implemented; see [implementation status](implementation-status.md). Full acceptance benchmarks remain unrun. The [V1 behavior specification](v1-specification.md) provides concrete proposed rules and parameters; the [acceptance matrix](acceptance-matrix.md) supplies the measurement protocol.

## Established requirements

- Admins can manage AI world parameters.
- Admins can test the game in accelerated simulations to inspect behavior, progression, and balance over longer periods.
- World simulation runs on the server, including every accelerated admin test; the browser submits controls and displays committed results.
- Initial benchmark targets are 100x with fixed inputs and 10x with fresh world AI for 100 agents, as confirmed by the user; achieved performance remains unmeasured.

User story: **As an admin, I want to test the game at increased simulation speed so I can observe longer-term outcomes, tune world parameters, and find gameplay problems without waiting for normal game time.**

The broader controls and workflows below are proposals. Implemented OpenAI controls and their narrower limits are documented in [OpenAI implementation](openai-world-manager.md). The current scope is admin playtesting, with isolated test worlds as the proposed implementation. Live multiplayer acceleration is a separate, deferred extension.

The [UI and graphics specification](ui-design.md) defines the responsive admin workspace, run/settings screens, state feedback, object inspection, and client rendering checks. It uses the same extensible visual system as the player app.

## Admin playtest experience

The admin selects a test scenario or snapshot, adds test agents using chosen model versions, adjusts world settings, and runs the game at a selected pace. The world view shows actual simulated activity and elapsed game time. The admin can slow down or pause to inspect agents and events, change settings at a recorded boundary, then continue or restart from the starting state to compare outcomes.

An initial acceptance scenario is to run the same resource-collection game at normal and accelerated pace, inspect a failed delivery or recovery event, adjust a parameter, and compare another run. As progression, cooperation, construction, and world AI become available, the same test mode exercises those systems. A full-game playtest includes fresh world AI; fixed-input benchmarks remain separately labeled.

Target selectable speeds and a run-until-game-time control, with requested and achieved speed visible. The confirmed target multipliers and population are above; the proposed benchmark runs six simulated hours. The supported speed range and practical limits must be measured.

## AI world configuration

Provide an admin console to inspect current settings, edit a candidate configuration, validate it, and apply it to a selected world. The following describes the broader candidate groups; the V1 specification defines a smaller proposed catalog with defaults, ranges, units, and enforcement rules.

| Parameter group | Example controls | Intended effect |
| --- | --- | --- |
| World direction | Cooperation, exploration, or scarcity objectives and their relative priorities | Guide the world AI's choice of opportunities |
| Development cadence | Simulated interval between evaluations, event cooldowns, and maximum concurrent developments | Control how often conditions change |
| Resources and environment | Resource availability and regeneration bounds; permitted environmental changes | Shape opportunities and scarcity within supported mechanics |
| Hazards and disruption | Allowed hazard categories, intensity limits, and recovery intervals | Bound disruption and leave agents time to adapt |
| AI authority | Allowed development operations and per-development change budgets | Define which world changes the AI may propose |
| Generation operations | Supported model, instruction version, and request or spending caps | Manage generation behavior and operating cost |

Separate preferences sent to the AI from limits enforced by the simulation. A preference for cooperation is guidance; a maximum resource change or prohibited operation is a server-validated constraint. Configuration cannot introduce actions or mechanics the simulation does not support.

Start with world-wide settings. Region overrides are deferred; V1 parameter ranges are proposed in the specification and must be validated in playtests. Show units, active values, pending changes, and the configuration version. Validate individual values and their combinations before activation.

Administrative access must be checked on the server for configuration and run operations. Record the actor, changed values, reason, and effective turn. Apply a configuration atomically at a turn boundary. In-flight AI proposals carry their configuration version; reject or revalidate them if their assumptions no longer apply. Restoring an earlier configuration changes future behavior without rewinding world history.

## Accelerated run workflow

1. Select an initial scenario or a consistent world snapshot, including agent state and deployed model versions.
2. Create an isolated run with a selected configuration, rules version, random seed, agent population, and world-AI mode.
3. Set a target pace or run as fast as available compute permits, plus a stopping horizon and operating budget.
4. Start, pause, resume, stop, or advance one logical turn. Inspect the run and its metrics as it progresses.
5. Compare the result with a baseline or another configuration from the same starting snapshot. Retain the run settings and outcome summary.

Speed labels describe requested pace relative to the normal world clock. The 100x fixed-input and 10x fresh-AI rates are confirmed benchmark targets, not performance promises. Show achieved speed separately. A simulated day uses the same gameplay duration in every run; V1 proposes 86,400 one-second logical turns.

Use the same server world-simulation engine, logical turns, agent decisions, action resolution, reward accounting, and AI scheduling semantics as ordinary play. Acceleration makes server workers process turns more quickly in real time. Browser rendering may sample frames while the server still processes the required turns; client frame rate never drives the simulation clock. Keep on-device model training separate: faster world execution does not supply additional player demonstrations or change model weights by itself.

Every run also records a player-intervention mode: fixed policies with no player commands, scheduled recorded deployments/purchases, or manual admin intervention. Fixed-policy runs measure behavior without continuing player teaching. Recorded interventions use existing actually trained checkpoints and validated player commands. This distinction is required when interpreting long-term progression; a fast world run does not establish that players would teach or choose research in the simulated way.

Growth, upkeep, cooldowns, and AI-development intervals use simulation time where they are game mechanics. Request limits, spending caps, and execution deadlines use wall-clock time. Pauses and restarts preserve logical time and pending work. A budget or throughput limit should reduce achieved speed or pause the run with a visible reason, rather than silently skipping gameplay or AI updates.

## World-AI modes and comparisons

| Proposed mode | Use | Evidence limit |
| --- | --- | --- |
| Fresh AI generation | Evaluate how the world AI responds to each run's evolving state | Generation can vary; latency and cost constrain speed |
| Recorded proposals | Replay a retained development sequence for controlled engine comparisons | Proposals must pass their preconditions; results do not evaluate fresh AI adaptation |
| Fixed scenario with AI disabled | Measure agent behavior and simulation throughput under controlled conditions | Results do not represent the complete AI-driven world |

Display the selected mode in run reports. Do not silently substitute recorded or disabled AI to meet a speed target. A seed alone cannot guarantee identical fresh AI outputs. Retain generated proposals, acceptance decisions, versions, and resolved events; claim exact reproducibility only after demonstrating it in a specified execution environment. For fresh AI comparisons, use repeated runs to distinguish variation from a parameter effect.

## Isolation and results

Test runs have separate state, deployments, event history, inventories, and reward ledgers. Simulation copies of agents do not become additional live deployments. Run permissions must prevent writes to live player progress or payouts. Initial tests should use test agents; access to snapshots of player worlds follows administrative permissions.

The proposed promotion workflow applies a selected configuration to future live turns. It does not merge simulated inventories, discoveries, or rewards into the live world. If live-world acceleration is later selected, define its player-visible pacing and offline progression rules explicitly.

Reports should include the source snapshot, configuration and model versions, seed, AI mode, simulated duration, requested and achieved speed, completion or stop reason, and compute or generation cost. Compare resource levels, completed work, idle time, recovery events, rewards, and cooperative outcomes as those systems become available.

## Prototype sequence and acceptance

- During the first learning prototype, provide authenticated access, a reusable server world-simulation engine, isolated practice/evaluation runs, validated candidate-model uploads, and a browser playtest view with server-controlled pacing and pause.
- During persistent-world work, extend that foundation with durable accounts, versioned configuration history, live-world snapshot forks, and larger test cohorts.
- During AI-development work, expose AI parameters and measure accelerated runs with fresh generation.

Demonstrate that authorized admins can change settings while ordinary players cannot; changes take effect at the recorded turn; pause and restart preserve run state; retries do not duplicate outcomes; and test runs leave the live world unchanged. The admin must be able to watch accelerated gameplay, inspect a specific outcome, adjust a parameter, and compare a new run. For a fixed scenario and recorded inputs, compare normal and accelerated execution at the same logical horizon. Benchmark fresh-AI runs separately and report their cost and achieved speed.

Use the confirmed speed/population targets and the proposed horizon, budget, fixtures, and gates in the acceptance matrix. Freeze a protocol version before performance testing. See the [prototype plan](prototype-plan.md) and [decision record](decisions.md) for staging, ownership, and remaining assumptions.
