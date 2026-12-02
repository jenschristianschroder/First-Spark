# Decisions and open questions

Last updated: 2026-12-02.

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
| D08 | Host the mobile web app and server simulation on Vercel, with Neon persistence | Agreed hosting requirement for the prototype and subsequent validation; retain on-device training |
| D09 | Admins can manage AI world parameters | Provide administrative configuration with explicit scope, validation, and change history |
| D10 | Admins can test the game in accelerated simulations | Observe longer-term behavior, progression, and balance without waiting for normal game time; use the gameplay simulation rules and measure achievable speed |
| D11 | Every new player agent starts untrained | Initialize new weights and an empty teaching dataset; no pretrained starter policy, copied player knowledge, or task-solving fallback |
| D12 | Target 100x with fixed inputs and 10x with fresh world AI for 100 agents | Treat these as benchmark targets accepted by the user, not measured capability or a deployment guarantee |
| D13 | World simulation runs on the server, including accelerated admin testing | Execute live, practice, and evaluation worlds on the server from M0; the browser handles presentation, teaching inputs, and on-device model training |
| D14 | Graphics should be simple, scale with complexity, and support agents' inventions | Use a neutral presentation rather than the rejected cartoonish concept; preserve meaningful structure and readability as the world grows |
| D15 | The UI should feel like a native app | Use consistent app navigation, responsive controls, and familiar inspection/task flows within the preferred mobile-web delivery |
| D16 | Graphics must support future features without being constrained by the current graphical components | Separate presentation from gameplay types; unfamiliar objects need generic display and inspection, with versioned extension and fallback paths |

| D17 | Use OpenAI for the world manager | Server-only OpenAI requests; validate proposals before applying them, independently of player policy training |

| D18 | Manage keys and secrets in GitHub Actions | Shared repository secrets are inherited by preview and production; environment secrets/variables can override them. Deployment copies supplied runtime values into the selected Vercel environment. |

## Features under investigation

| ID | Feature | Current design boundary |
| --- | --- | --- |
| F01 | Agents construct structures | Useful buildings, shared projects, costs, and ownership need design and testing |
| F02 | Agents invent things not individually authored | Investigate compositional mechanisms; unrestricted new laws are not established scope |
| F03 | Enhanced spectating | Cinematic/follow-camera refinements, selected highlights, and social viewing remain under investigation; basic observation, inspection, and correction are included in the proposed V1 milestones |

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
| P13 | Use abstract top-down 2D geometry, declarative visual descriptors, and detail that changes with density, zoom, and selection | New entity kinds can use generic geometry and property inspection; trusted view adapters and fallbacks accommodate later features without a fixed illustration catalog |
| P14 | Use World, Teach, and Agent tabs with adaptive object inspectors and a dedicated admin workspace | Keeps the world central and provides familiar app interaction patterns; validate with UI mockups |

## V1 working baseline and owners

The [V1 behavior specification](v1-specification.md) supplies concrete defaults for technical design; the [acceptance matrix](acceptance-matrix.md) supplies test definitions. The [UI and graphics design specification](ui-design.md) separates confirmed simplicity, extensibility, and native-feel requirements from proposed screens, tokens, presentation contracts, and rendering targets. Except for established direction, working baselines are proposed assumptions, not user-approved details or demonstrated behavior.

| ID | Baseline decision | Decision owner | Review milestone |
| --- | --- | --- | --- |
| V01 | M0 on-device learning with server practice worlds; M1 persistent shared teaching loop; M2 AI-driven V1 pilot | Product owner (user) | M0 technical design |
| V02 | Demonstration/correction teaching, reactive observations, and eight action choices | Product owner | M0 technical design |
| V03 | Bounded grid, explicit one-second logical turns, resource delivery, energy/recovery, and seeded resource contention | Product owner; engineering defines the contract | M0 technical design |
| V04 | Learning thresholds, proposed iPhone/Android reference devices, and held-out evaluation protocol | Product owner and playtest lead | Freeze before M0 evaluation |
| V05 | One reward and upgrade, no outage catch-up, owner data visibility, and bounded replay/model retention | Product owner | Before M1 persistence/API design is finalized |
| V06 | Isolated test worlds and explicit fixed-policy, recorded-intervention, or manual-intervention modes | Product owner; engineering validates isolation | M1 design |
| V07 | Bounded AI operation catalog, parameter ranges, generation failure behavior, and proposed run budget | Product owner; engineering validates enforceability | Before M2 implementation or paid runs |
| V08 | Six-hour performance fixture, matched comparison protocol, and measured end-to-end execution | Product owner and engineering | Freeze before A13/A15 measurement |
| V09 | Adaptive player/admin views, neutral graphics, generic visual descriptors, and UI/rendering acceptance fixtures | Product owner; engineering defines contracts and measures; playtest lead evaluates comprehension | M0 UI/technical design; extend checks for M1/M2 features |

Engineering and playtest lead are responsibility roles; no additional individual has been assigned by this document. Technical design may proceed against the stated assumptions. Revise this register and the linked specification before changing a baseline used for measurement.

## Open product decisions

| Question | Why it matters | When to resolve |
| --- | --- | --- |
| Which palette, perspective, and layout refinements best fit the simple, extensible graphics direction? | D14–D16 establish the goals and reject the cartoonish approach; the UI specification supplies an abstract top-down baseline for review | UI mockup and reference-device review |
| Does demonstration/correction teaching meet the V1 usability and learning gates? | V02 is the working method; natural-language and reward-programming interfaces remain deferred | Local-learning prototype |
| Which rewards and currencies exist? | Defines incentives, inflation, and progression | Before persistent economy testing |
| How do capabilities, research dependencies, and specialization work? | Shapes strategy and compatibility between model versions | Before a broader research tree |
| Should the proposed one-second normal turn pace change after testing? | V03 provides a baseline; measured responsiveness and runtime determine revisions | Persistent-world prototype |
| How much can the world AI change, and how often? | Affects coherence, fairness, and whether agents can adapt | AI-development prototype |
| Are the V1 parameter defaults and bounds useful in playtests? | V07 provides a concrete initial catalog; region overrides are deferred | AI-development prototype |
| Are the proposed six-hour horizon and USD 5 run ceiling appropriate and feasible? | D12 fixes the requested speed/population targets; duration and budget remain proposed and no performance has been measured | Before benchmark execution or paid runs |
| What are land, structure, and shared-project permissions? | Determines cooperation and conflict | Construction prototype |
| Is PvP supported, and what can be lost? | Changes training pressure and the cost of being away | Before competitive features |
| What counts as a novel invention and who gets credit? | Determines discovery rewards and collaborative research | Invention prototype |
| Can players share, sell, or keep designs and model knowledge private? | Affects the social economy and visibility | Before sharing or trading |
| How are long absences and offline earnings handled? | Affects world population, compute cost, and progression | Before extended playtests |
| What scale and latency should be supported? | Determines capacity planning and region design | After measured load tests |
| Is there monetization, and what form does it take? | Affects access, fairness, and operating costs | After evidence of the core appeal |

The clarified acceleration requirement concerns admin playtesting. Accelerating the live multiplayer world is a separate, deferred extension and does not block the test mode.

## Current evidence limits

Formal device benchmarks, gameplay playtests, economy simulations, held-out learning acceptance tests, and scale benchmarks have not been run for First Spark. Narrower automated and hosted checks are documented separately. Browser ML and emergent-tool-use research are relevant references, not proof of this particular design.

An M0 prototype, schema, and private deployment are now provided. Its initial models are newly initialized; trained candidates arise only from supplied demonstrations. [Implementation status](implementation-status.md) records the deployed stack, supported workflows, and remaining gates. No broader release date is selected.

## Prototype implementation choice

The M0 prototype now uses Next.js on Vercel, Neon Postgres, and Neon Auth. The initial Sites/Cloudflare implementation was an unapproved departure and is superseded. D08 is a hosting requirement, not a suggestion. Automated runs have explicit four-minute server execution sessions and durable checkpoints; the user resumes longer runs. Continuous background scheduling, full learning/device gates, full world-AI acceptance, and multiplayer remain unfinished. An initial OpenAI manager now supports bounded resource and hazard proposals in isolated admin tests; see [implementation](openai-world-manager.md).

## Change record

| Date | Change |
| --- | --- |
| 2026-12-01 | Recorded the initial game direction, separated proposals and open questions, and defined staged prototype evidence |
| 2026-12-01 | Added admin control of AI world parameters and accelerated world simulations as requirements, with proposed snapshot runs and staged validation |
| 2026-12-01 | Clarified that fast simulations are for admin playtesting; added an early test workflow and deferred live-world acceleration beyond this scope |
| 2026-12-02 | Reviewed technical-design gaps; added a V1 behavior baseline, acceptance matrix, decision ownership, and explicit simulation-intervention modes |
| 2026-12-02 | User confirmed untrained starting agents and accepted 100x fixed-input / 10x fresh-AI benchmark targets for 100 agents |
| 2026-12-02 | User clarified that world simulation runs on the server; moved practice/evaluation execution and basic server access, model validation, and run controls into M0 while retaining on-device model training |
| 2026-12-02 | User specified simple graphics that scale with complexity, support inventions, and feel native at the UI level; recorded a proposed component-based visual system and app navigation |
| 2026-12-02 | User rejected the cartoonish concept and required support for future features beyond current graphics; replaced the initial direction with a UI/graphics specification, extensible presentation contract, and staged acceptance checks |

| 2026-12-02 | Reaffirmed Vercel and Neon as required hosting; migrated M0 to Next.js, Neon Postgres, and Neon Auth, with isolated preview data and four-minute server sessions |

When a decision is resolved, update its status here and amend the affected design and prototype documents in the same change.
