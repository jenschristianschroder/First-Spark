# First Spark

**Teach one mind. Change a world.**

First Spark is a proposed persistent multiplayer game in which each player trains one small decision model on their own device, deploys it as an autonomous agent, and watches it explore, cooperate, build, and invent in a shared world. A separate world AI develops the environment in response to what happens there.

The player shapes behavior through training. The agent acts independently in the world and earns resources, experience, and opportunities for further research.

## Project status

**Concept and design documentation.** This repository does not yet contain a playable game, trained model, application, or deployed infrastructure. The documents distinguish established direction from proposals and unresolved feasibility questions.

The preferred delivery platform is a mobile web app, with Vercel and Neon as the initial backend stack. Massive multiplayer is an ambition to validate through staged prototypes and load testing.

## Core direction

- **One agent per player:** a persistent identity with one active deployment.
- **Real local training:** each new agent starts untrained; players improve its compact decision model in their phone's browser.
- **Server world simulation:** live worlds, practice scenarios, candidate evaluations, and accelerated admin runs execute on the server. The browser renders results and provides controls and on-device training.
- **Autonomous participation:** the deployed model runs on the backend, including while its player is away.
- **An evolving world:** world developments come from AI responding to shared state and history.
- **Learned decisions:** small models choose agents' actions; consistent rules resolve those actions.
- **Progression:** work and discoveries support levels, research, and enhanced capabilities.
- **Construction and invention:** investigate structures and useful designs that were not individually authored as game objects.
- **Spectating:** watch behavior, review significant moments, and turn observations into further training.
- **Administration and playtesting:** admins can manage AI world parameters and test the game in accelerated simulations to inspect behavior, progression, and balance over longer periods. Exact controls and achievable speeds remain to be validated.
- **Graphics and interface:** simple, neutral graphics must scale with world complexity and unfamiliar inventions without a fixed artwork catalog; the mobile interface should feel like a native app.

The setting, precise palette and perspective, economy, exact training interface, and competitive rules are still open within this direction.

## Documentation

| Document | Contents |
| --- | --- |
| [V1 behavior specification](docs/v1-specification.md) | Milestones, untrained agents, proposed gameplay rules, admin parameter catalog, and decision ownership |
| [Acceptance matrix](docs/acceptance-matrix.md) | Learning gates, device tests, 100-agent speed benchmarks, and the technical-design sequence |
| [UI and graphics design specification](docs/ui-design.md) | Player/admin screens, adaptive layouts, extensible graphics, design tokens, accessibility, and rendering acceptance checks |
| [Game design](docs/game-design.md) | Player experience, training, progression, multiplayer, construction, and spectating |
| [World AI and invention](docs/world-and-invention.md) | AI authority, world consistency, experimental construction, and the limits of invention |
| [Administration and accelerated simulation](docs/admin-and-simulation.md) | Admin parameter controls, simulation runs, comparison, and live-world boundaries |
| [Technical architecture](docs/architecture.md) | Proposed browser, Vercel, and Neon responsibilities; model deployment and world updates |
| [Prototype plan](docs/prototype-plan.md) | Staged experiments, evidence to collect, and gates before expanding scope |
| [Decisions and open questions](docs/decisions.md) | Established direction, proposed choices, and unresolved product decisions |

For technical-design preparation, start with the V1 behavior specification, UI and graphics specification, acceptance matrix, and decision record. The broader game design describes the longer-term direction; the prototype plan orders implementation and evidence gathering.

The confirmed admin benchmark targets are 100x with fixed inputs and 10x with fresh world AI for 100 agents. These are targets, not measured performance. Other V1 numerical defaults are explicitly proposed and remain reviewable.

## Working principles

Players should be able to notice what their agent learned, understand an observable failure, and make a useful correction. Improvements should matter in unfamiliar situations and in interactions with other players.

AI-generated developments must change actual shared state. Inventions must have reproducible behavior. Spectating and replays must reflect events that occurred in that state.

Small models, mobile training performance, believable world development, and invention are hypotheses to test. Record evidence before treating them as solved features.

## Updating the design

When a decision changes, update [the decision record](docs/decisions.md) and the affected design document together. Keep examples labeled as examples, and keep proposed capabilities separate from implemented behavior.
