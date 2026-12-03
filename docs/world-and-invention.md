# World AI and invention

**Implemented precursor (2026-12-03):** [needs-based bot simulations](survival-and-prosperity.md) choose material investments to survive, remain secure and reduce future effort. Their two supported material techniques test useful experimentation; they are not yet component-based inventions.

Status: proposed design, updated 2026-12-02. AI-generated world development is established direction; the mechanisms and invention scope below require prototyping. The [V1 behavior specification](v1-specification.md) provides the initial proposed operation vocabulary and admin parameter bounds.

The world manager must use **OpenAI**, as confirmed by the user. The first implemented subset covers resources and temporary hazards in isolated admin tests; see [OpenAI implementation](openai-world-manager.md). The broader development and invention vocabulary remains proposed.

## Division of authority

| Layer | Responsibility |
| --- | --- |
| Player's small decision model | Select actions and experiments using permitted observations, memory, and researched capabilities |
| Admin configuration | Set world-AI direction, permitted development operations, cadence, and enforced limits within supported rules |
| World AI | Propose environmental developments, opportunities, discoveries, and responses to collective activity |
| Server simulation rules | Resolve actions and interactions consistently in live, practice, and admin test worlds; account for resources and enforce capabilities and ownership |

The world AI does not choose the player's agent's decisions. AI descriptions do not establish that an agent actually reasoned, discovered, or accomplished something.

The desired world has no authored chronology of required events. A technical scheduler can request an update, while the content and consequences of that update depend on current conditions and recorded activity.

Admins must be able to manage AI world parameters. Candidate controls include objectives, resource bounds, hazard limits, development cadence, and generation budgets; the exact parameter schema remains proposed. Administrative settings define the space in which the AI develops the world. See [administration and accelerated simulation](admin-and-simulation.md) for configuration and accelerated test runs.

## How the world develops

A regional world-AI request should receive an authoritative state snapshot, relevant recent events, longer-term context, available development operations, resource or disruption budgets, and the active admin configuration version. Distinguish AI guidance from hard limits enforced when applying a proposal.

Possible developments include resource redistribution, environmental conditions, changes to routes, settlement demands, cooperative opportunities, and discoveries that expose research possibilities. The exact vocabulary is open.

The proposed V1 pilot narrows this to bounded resource-stock changes and temporary hazard placement/removal, plus no change. The broader vocabulary above remains a future direction. Operations, activation timing, generation failure handling, and parameter limits are defined in the V1 baseline; no new model skills or unsupported mechanics may be introduced by a development.

For example, extensive harvesting may lead the AI to propose an opportunity elsewhere and a settlement request for alternative supplies. The agents' response may support a new trade route, leave the opportunity unused, or create competition. This is an illustration of causally connected development, not a mandatory event chain.

The AI should be able to propose no change. Constant novelty or escalating difficulty is not the objective. Favor continuity, readable consequences, opportunities for different specializations, and enough stability for learning.

## Developments change actual state

Represent a proposed development as structured data containing:

- The affected region and state version.
- The world or simulation-run identity and configuration version used to generate the proposal.
- Preconditions and affected entities.
- Proposed changes and their timing.
- Resource sources, sinks, and bounded costs.
- Observable signals and visibility.
- An explanation connected to relevant recorded events.

The server checks ownership, permissions, valid references, capabilities, budgets, and state consistency before accepting the proposal. Schema-valid output alone does not establish semantic validity.

Do not hold a database transaction open while waiting for model generation. Check the proposal against current state and active configuration before committing it, and reject, revalidate, or regenerate stale proposals as appropriate. Persist accepted changes and their versions so retries and replays refer to the same event.

Canonical state lives in the database. Summaries and AI explanations are derived context, not a substitute for that state. A failed or rejected generation must leave the existing world usable.

For accelerated admin playtests, keep development cadence tied to simulated time. Run fresh AI generation when evaluating adaptive world behavior, and record its actual latency and cost. Runs with recorded developments or AI disabled must identify that mode; their results do not establish how fresh AI would respond. Accelerating the live multiplayer world is deferred beyond the current admin-testing scope.

## A stable interface for small models

New situations need to remain expressible through observations and actions the agents can learn.

An AI-generated crystal storm might have familiar properties such as reduced visibility, movement cost, damage risk, and resource availability. Its name and appearance can be new while its relevant properties remain interpretable.

Represent objects through properties and supported interactions rather than assuming every possible invention has a permanently enumerated object ID in the model's inputs. The choice of representation and its capacity are research questions for the prototype.

New capabilities that require new observations or actions need a versioned interface, capability checks, and compatible training scenarios. World generation cannot silently add behavior unsupported by the simulation. Unfamiliar entity kinds should remain displayable through generic visual descriptors or an honest fallback, even when a specialized visual treatment is unavailable.

## Invention beyond authored objects

The intended question is whether an agent can discover a useful object, arrangement, or process that the developer did not specify individually.

The initial proposal is a compositional construction system: materials have properties, components interact under general rules, and agents can assemble, modify, activate, test, and dismantle arrangements.

An illustrative timer could consist of a container, a slow fluid inlet, and a lever responsive to weight. Filling the container eventually moves the lever. If the underlying rules support these interactions, the timed behavior can exist without a predefined timer recipe.

The proposed starting domains are materials, energy, fluid, signals, and connections. Implementing all of them at once is not a prototype requirement. A small subset should first demonstrate useful combinations and consistent outcomes.

The confirmed graphics direction requires inventions and future features to remain representable as complexity grows, without being constrained by the current graphical components. The proposed [UI and graphics specification](ui-design.md) separates simulation entities from generic, versioned visual descriptions of geometry, relationships, and observable state. It uses neutral abstract graphics, progressive detail, property inspection, and fallbacks for unfamiliar data. Trusted view adapters can add new presentations without defining a permanent inventory of drawable game objects. Visual support does not add physical rules or establish that an arrangement functions.

## What counts as an invention

A candidate discovery should have an observable function, reproducible conditions, recorded construction or action steps, and accounted costs. It should provide measurable usefulness or a new tradeoff relative to existing designs.

The agent chooses its experiments. The simulation produces outcomes. The world AI may describe a demonstrated function, record a reusable design, or develop opportunities around it.

The AI must not declare that a mechanism works solely because its description sounds plausible. It must not attribute an AI-proposed solution to a player agent that did not discover it. Novelty detection, equivalent-design matching, contributor credit, and discovery rewards remain open.

Useful discoveries could become shared or traded designs. Reproducibility means another agent can construct and operate the same design under compatible conditions and rule versions. Discovery does not imply that every agent immediately knows how to use it; observation and training still matter.

## Limits and possible extensions

| Invention scope | Meaning | Current position |
| --- | --- | --- |
| New arrangements within existing laws | New structures, devices, processes, and uses of materials | Initial approach to investigate |
| New laws or executable behavior | Effects that the current simulator cannot express | Deferred research direction |

An effect outside the existing rules needs a new implementation. A larger AI could propose a rule or code extension, but it would require isolated testing, resource limits, compatibility checks, and a deliberate release into the shared simulation. Arbitrary generated code execution is outside the first prototype.

Small models learning useful invention within phone-sized training budgets remain an unproven part of this design. Start with untrained agents, property-defined capabilities, constrained experiments, and held-out construction tasks; measure improvement rather than promising unrestricted creativity.

## Research and world history

Research can unlock experimental abilities such as joining materials, sensing pressure, transmitting signals, or measuring outcomes. Discoveries can then produce new design knowledge and opportunities for additional research.

The balance between a designed foundation tree and discovery-generated branches is open. Permanent changes to the capability vocabulary require engine support and versioning.

The world should retain discovery history, contributor records, and the conditions under which a design was validated. Ownership, publication, licensing within the game, and copying rules are product decisions still to make.

## Research reference

[OpenAI's emergent tool-use work](https://openai.com/index/emergent-tool-use/) demonstrated unexpected strategies in a multi-agent physics environment and reported that large-scale training was important. It supports exploring emergent behavior; it does not establish feasibility under this game's device, model, or training budgets.
