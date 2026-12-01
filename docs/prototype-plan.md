# Prototype plan

Status: proposed sequence, 2026-12-01. Nothing below is marked complete. This is a learning plan rather than a release schedule or a claim that the full design is feasible.

## First playable target

One region, one agent per player, a small set of observations and actions, real browser training, server-side deployment, and a view of actual activity.

The first complete experience is: teach the agent a useful behavior, deploy it alongside other agents, close the browser, return to its activity, and use a recorded mistake to improve the next model version.

Choose a deliberately small environment. A grid or simple spatial map with resources, a return point, and one recognizable hazard is a candidate. The final game's setting and visual style need not be decided to test this loop.

## Stage 1: demonstrate useful local learning

Build a practice environment and a compact model that learns from demonstrations and corrections. Compare it with a simple baseline policy and its own earlier checkpoint.

Evidence to collect:

- Improvement on held-out scenarios, beyond the exact demonstration layout.
- Time, memory, responsiveness, and interruption recovery on representative iPhone and Android browsers.
- Whether a player can recognize a mistake and provide a correction that helps.
- Regression on previously learned tasks after a new lesson.
- Agreement between browser and proposed server inference.

**Gate:** show meaningful, reproducible improvement within a practical mobile session. Set explicit numerical targets before measuring; none have been selected yet. If this fails, reduce the task or model complexity before adding world scope.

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

Evidence to collect:

- Proposed developments respond to actual activity and change playable state.
- Stable observations and actions remain sufficient for agents to respond.
- Invalid, stale, or contradictory proposals are handled without corrupting the world.
- Accepted developments remain consistent across retries and replays.
- Periods without a new development are supported.
- Generation cost and cadence are measured for the whole region.

**Gate:** players can connect developments to world history and adapt through training. Decorative narration alone does not meet the goal.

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
