# Decisions and open questions

Last updated: 2026-12-01.

This document records the current design intent. It does not establish that a feature is implemented or technically validated.

## Status meanings

- **Established direction:** an explicit preference or requirement from the game discussion.
- **Feature under investigation:** a capability discussed as desirable; scope and feasibility remain open.
- **Proposal:** a suggested way to implement or support the direction, subject to change.
- **Open:** a decision that has not been made.

## Established direction

| ID | Decision | Implication |
| --- | --- | --- |
| D01 | First Spark is the working title | Use it consistently in the repository; the tagline is a working proposal |
| D02 | Each player has one agent | Preserve a continuing identity and a single live deployment |
| D03 | Players train a small model on their own device | Local learning is part of the central interaction and must be demonstrated |
| D04 | Agents coexist in a multiplayer world | Shared state and interaction are fundamental; massive multiplayer is a potential later scale |
| D05 | Activity generates progression | Design useful work and discovery rewards, levels, and capability research |
| D06 | World developments are driven by AI | Developments respond to state and history rather than a programmed chronology |
| D07 | Agent decisions can use small decision models | Keep autonomous action selection distinct from world generation |
| D08 | Prefer a mobile web app with Vercel and Neon | Validate browser training and backend simulation on this stack first |
| D09 | Admins can manage AI world parameters | Provide administrative configuration with explicit scope, validation, and change history |
| D10 | Admins can test the game in accelerated simulations | Observe longer-term behavior, progression, and balance without waiting for normal game time; use the gameplay simulation rules and measure achievable speed |

## Features under investigation

| ID | Feature | Current design boundary |
| --- | --- | --- |
| F01 | Agents construct structures | Useful buildings, shared projects, costs, and ownership need design and testing |
| F02 | Agents invent things not individually authored | Investigate compositional mechanisms; unrestricted new laws are not established scope |
| F03 | Players spectate their agent | Live viewing, inspection, highlights, and replay are proposed elements |

## Working proposals

| ID | Proposal | Reason / evidence needed |
| --- | --- | --- |
| P01 | Teach with demonstrations and replay corrections | Makes behavior visible and teachable; validate learning and usability |
| P02 | Keep immutable model versions and one active deployment | Enables iteration while preserving the agent's identity and history |
| P03 | Enforce capabilities and world rewards on the server | Local model uploads and training claims must not determine entitlement |
| P04 | Use structured, validated world-AI proposals | Makes generated developments consistent, persistent, and replayable |
| P05 | Start with discrete turns and one bounded region | Provides a measurable simulation and recovery model |
| P06 | Build invention from interacting properties and components | Allows unprovided designs with reproducible behavior |
| P07 | Keep practice generous; avoid scarcity based on local training counters | Players control their own devices and need room to experiment |
| P08 | Prefer recoverable failures during early playtests | Preserves learning and attachment while loss rules are undecided |
| P09 | Use "Teach one mind. Change a world." as the working tagline | Communicates teaching and shared-world impact |
| P10 | Start accelerated admin tests in isolated worlds created from scenarios or snapshots | Compare parameter sets without changing live player progress; live-world acceleration is deferred beyond the current playtesting scope |
| P11 | Version world configuration and activate changes at turn boundaries | Associate outcomes with settings and restore earlier settings for future turns |
| P12 | Reuse the gameplay simulation rules for normal and accelerated runs | Test actual world behavior and measure achieved throughput without changing logical turn length |

## Open product decisions

| Question | Why it matters | When to resolve |
| --- | --- | --- |
| What setting and visual style should the game use? | Defines agent identity and how players interpret resources and constructions | Before a polished presentation prototype |
| How do players teach, and how much technical control do they get? | Determines accessibility and the learning algorithm | Local-learning prototype |
| What does the initial agent already know? | Determines the first-session experience and required training time | Local-learning prototype |
| Which rewards and currencies exist? | Defines incentives, inflation, and progression | Before persistent economy testing |
| How do capabilities, research dependencies, and specialization work? | Shapes strategy and compatibility between model versions | Before a broader research tree |
| How fast does the world advance? | Affects spectating, usefulness of decisions, server cost, and offline play | Persistent-world prototype |
| How much can the world AI change, and how often? | Affects coherence, fairness, and whether agents can adapt | AI-development prototype |
| Which AI world parameters, ranges, and world or region overrides should admins control first? | Defines the initial admin console and validation rules; categories are proposed in the admin design | Admin configuration prototype |
| What simulated duration, agent count, speed target, and cost budget should accelerated runs support? | Defines measurable performance targets; no multiplier is guaranteed yet | Accelerated simulation prototype |
| What are land, structure, and shared-project permissions? | Determines cooperation and conflict | Construction prototype |
| Is PvP supported, and what can be lost? | Changes training pressure and the cost of being away | Before competitive features |
| What counts as a novel invention and who gets credit? | Determines discovery rewards and collaborative research | Invention prototype |
| Can players share, sell, or keep designs and model knowledge private? | Affects the social economy and visibility | Before sharing or trading |
| How are long absences and offline earnings handled? | Affects world population, compute cost, and progression | Before extended playtests |
| What scale and latency should be supported? | Determines capacity planning and region design | After measured load tests |
| Is there monetization, and what form does it take? | Affects access, fairness, and operating costs | After evidence of the core appeal |

The clarified acceleration requirement concerns admin playtesting. Accelerating the live multiplayer world is a separate, deferred extension and does not block the test mode.

## Current evidence limits

No device benchmarks, gameplay playtests, economy simulations, model evaluations, or scale tests have been run for First Spark. Browser ML and emergent-tool-use research are relevant references, not proof of this particular design.

No game implementation, model artifact, database schema, deployment, or release date has been selected or delivered as part of this initial documentation.

## Change record

| Date | Change |
| --- | --- |
| 2026-12-01 | Recorded the initial game direction, separated proposals and open questions, and defined staged prototype evidence |
| 2026-12-01 | Added admin control of AI world parameters and accelerated world simulations as requirements, with proposed snapshot runs and staged validation |
| 2026-12-01 | Clarified that fast simulations are for admin playtesting; added an early test workflow and deferred live-world acceleration beyond this scope |

When a decision is resolved, update its status here and amend the affected design and prototype documents in the same change.
