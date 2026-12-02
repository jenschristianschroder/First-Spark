# First Spark

**Shape one mind. Change a world.**

First Spark is a proposed persistent multiplayer game in which each player develops one autonomous agent through property allocation and watches it explore, cooperate, build, and invent in a shared world. A separate OpenAI world manager develops the environment in response to what happens there.

Players shape their agent by allocating a limited pool of RPG-style property points. Gameplay earns more points and unlocks properties; research points pay for respec. Property allocation replaces the earlier demonstration-and-correction interface. The agent acts autonomously; how the initially untrained local model learns without demonstrations is a separate unresolved design task.

## Project status

**Playable earlier M0 prototype; revised player loop specified.** The repository now contains a private, server-backed teaching experiment with newly initialized agent weights, demonstrations, on-device neural-network training, server evaluation, and isolated admin simulations with an OpenAI world manager. The new [agent-development specification](docs/agent-development.md) is not implemented in the live app yet. The broader design remains a proposed target; the formal learning, device, and six-hour speed gates have not been demonstrated.

[Open the private prototype](https://first-spark-jcschrod.vercel.app) · [Implementation status and limitations](docs/implementation-status.md)

The agreed hosting stack is Vercel and Neon. This prototype uses Next.js on Vercel, Neon Postgres for persisted state, and Neon Auth for accounts. The simulation engine and model math remain independent of the hosting adapter. Massive multiplayer is an ambition to validate through staged prototypes and load testing.

## Core direction

- **One agent per player:** a persistent identity with one active deployment.
- **Agent development:** allocate finite points among properties and sub-properties; earn more points and unlocks through gameplay; spend research to respec.
- **Local learning:** the untrained starting model remains a requirement; the replacement for manual-example training needs a technical spike.
- **Server world simulation:** live worlds, practice scenarios, candidate evaluations, and accelerated admin runs execute on the server. The browser renders results and provides controls and on-device training.
- **Autonomous participation:** the deployed model runs on the backend, including while its player is away.
- **An evolving world:** world developments come from AI responding to shared state and history.
- **Learned decisions:** small models choose agents' actions; consistent rules resolve those actions.
- **Progression:** work and discoveries support levels, research, and enhanced capabilities.
- **Construction and invention:** investigate structures and useful designs that were not individually authored as game objects.
- **Spectating:** watch behavior, review significant moments, and turn observations into further training.
- **Administration and playtesting:** admins can manage AI world parameters and test the game in accelerated simulations to inspect behavior, progression, and balance over longer periods. Exact controls and achievable speeds remain to be validated.
- **Graphics and interface:** simple, neutral graphics must scale with world complexity and unfamiliar inventions without a fixed artwork catalog; the mobile interface should feel like a native app.

The setting, palette refinements, numerical property/economy balance, replacement learning method, and competitive rules remain open. The player interface is now property allocation.

## Documentation

| Document | Contents |
| --- | --- |
| [Agent development](docs/agent-development.md) | Current property-allocation direction, sub-properties, point budgets, progression, respec, UI, and learning boundary |
| [Implementation status](docs/implementation-status.md) | What the M0 prototype implements, checks performed, hosting boundaries, and next work |
| [V1 behavior specification](docs/v1-specification.md) | Milestones, untrained agents, proposed gameplay rules, admin parameter catalog, and decision ownership |
| [Acceptance matrix](docs/acceptance-matrix.md) | Learning gates, device tests, 100-agent speed benchmarks, and the technical-design sequence |
| [UI and graphics design specification](docs/ui-design.md) | Player/admin screens, adaptive layouts, extensible graphics, design tokens, accessibility, and rendering acceptance checks |
| [Game design](docs/game-design.md) | Player experience, training, progression, multiplayer, construction, and spectating |
| [GitHub deployment](docs/github-deployment.md) | GitHub repository/environment secrets, Vercel synchronization, verified release, and setup |
| [OpenAI implementation](docs/openai-world-manager.md) | Provider setup, validated world operations, admin controls, accounting, and audit |
| [World AI and invention](docs/world-and-invention.md) | AI authority, world consistency, experimental construction, and the limits of invention |
| [Administration and accelerated simulation](docs/admin-and-simulation.md) | Admin parameter controls, simulation runs, comparison, and live-world boundaries |
| [Technical architecture](docs/architecture.md) | Proposed browser, Vercel, and Neon responsibilities; model deployment and world updates |
| [Prototype plan](docs/prototype-plan.md) | Staged experiments, evidence to collect, and gates before expanding scope |
| [Decisions and open questions](docs/decisions.md) | Established direction, proposed choices, and unresolved product decisions |

For the revised player loop, start with [Agent development](docs/agent-development.md), which supersedes teaching-specific proposals. For technical-design preparation, also read the V1 behavior specification, UI and graphics specification, acceptance matrix, and decision record. The broader game design describes the longer-term direction; the prototype plan orders implementation and evidence gathering.

The confirmed admin benchmark targets are 100x with fixed inputs and 10x with fresh world AI for 100 agents. These are targets, not measured performance. Other V1 numerical defaults are explicitly proposed and remain reviewable.

## Working principles

Players should be able to notice what their agent learned, understand an observable failure, and make a useful correction. Improvements should matter in unfamiliar situations and in interactions with other players.

AI-generated developments must change actual shared state. Inventions must have reproducible behavior. Spectating and replays must reflect events that occurred in that state.

Small models, mobile training performance, believable world development, and invention are hypotheses to test. Record evidence before treating them as solved features.

## Updating the design

When a decision changes, update [the decision record](docs/decisions.md) and the affected design document together. Keep examples labeled as examples, and keep proposed capabilities separate from implemented behavior.

## Run and develop

Use Node.js 24 or later.

```sh
npm ci
npm run typecheck
npm test
npm run build
```

For local development, copy `.env.example` to `.env.local`, supply a pooled Neon `DATABASE_URL`, a direct `DATABASE_URL_UNPOOLED`, your branch's `NEON_AUTH_BASE_URL`, and a random `NEON_AUTH_COOKIE_SECRET` of at least 32 characters. Set `FIRST_SPARK_ADMIN_EMAILS` explicitly; admin access requires a verified email. Apply migrations with `npm run db:migrate`, then run `npm run dev`.

See [implementation notes](docs/implementation-status.md) for deployment, authentication, and the prototype's bounded server execution.

The world manager uses OpenAI via Vercel AI Gateway deployment authentication, or a server-only `OPENAI_API_KEY` for direct OpenAI access. See [OpenAI setup and limits](docs/openai-world-manager.md).

Manage shared keys as GitHub repository secrets and environment-specific values as GitHub environment secrets/variables. The [deployment workflow](docs/github-deployment.md) syncs the selected environment to Vercel and verifies each release.
