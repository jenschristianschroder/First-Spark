# Game design

**World and cognition revision (2026-12-04):** each agent should have a private home depot, explore a much larger partially known world, and research persistent memory. Agents begin with some research awareness and discover more paths as they progress. See [private homes, exploration, memory and research](exploration-memory-research.md) for established direction, proposed starting knowledge and implementation boundaries. The current shared-depot bot mode remains a historical test of the preceding model.

The enduring agent motivation is **survive and prosper**: survival, security and increasing useful capability. Gathering and construction are means, not prescribed objectives. The first isolated bot implementation and its limits are defined in [Survival and prosperity](survival-and-prosperity.md).

**Current validation scope (2026-12-03):** the owner is the only human player. [Private bot simulations](bot-simulations.md) supply other participants for testing specialization, scarcity, progression and shared construction. Broader multiplayer remains a future direction; scripted reference bot results do not establish learned invention or human enjoyment.

Status: concept design with V1 baseline, updated 2026-12-02. See [decisions and open questions](decisions.md) for established requirements and proposals. The [V1 behavior specification](v1-specification.md) narrows this longer-term direction into testable milestones.

## Long-term requirement

The game is intended to run indefinitely, for years, with one continuing agent and meaningful progression. Simulation horizons are test windows, not an endgame. Preserve earned identity and decisions; build recurring opportunities and useful specializations instead of relying on a finite milestone ladder. See [continuing progression and persistent-world design](lifetime-progression.md) for the implemented first slice, experiment plan and remaining invention/content work.

## Player promise

Develop one autonomous agent, choose its capabilities, and watch it find a place in a world shared with other players' agents.

The central satisfaction is recognizing the consequences of a chosen specialization: an agent carries more, sustains longer work, survives difficult conditions, cooperates, or eventually invents something useful. [Agent development](agent-development.md) defines the current property-allocation direction, replacing player demonstrations and corrections.

The setting is undecided. References to robots, settlements, charging, rivers, or workshops are illustrative, not commitments to a particular fiction. Simple graphics that support growing complexity and agents' inventions, with a native-feeling interface, are established direction. The [UI design](ui-design.md) proposes the presentation and navigation details.

## One persistent agent

Each player has one agent with a continuing identity, progression, inventory, and history. The proposed deployment rule permits one active model version for that agent at a time.

Every new player agent starts untrained: the briefing prototype initializes an empty action-value table with no pretrained strategy. The engine provides action meanings and legal-action checks. Players configure properties instead of teaching individual decisions; reviewed briefings establish bounded goals and isolated server practice supplies experience for on-device learning. The prototype retains explicit objective/stall memory; learned recurrent memory remains deferred. See [Agent briefings](agent-briefings.md).

Players may keep earlier model checkpoints and train a candidate version while the current version remains deployed. These are versions of the same agent's behavior. Training simulations do not produce additional live agents or world income.

Publishing a candidate replaces the active policy at a safe simulation boundary. Restoring an older policy does not rewind resources, research, location, or other world history.

Structures can supply storage, shelter, and machinery. Additional independently trained workers or a player-controlled colony are outside the current one-agent direction.

## Proposed play loop

1. **Configure:** allocate available points among unlocked properties and their children.
2. **Compare:** inspect concrete capability changes and optionally compare builds in isolated server scenarios.
3. **Activate:** commit a build at a recorded server turn boundary.
4. **Observe:** watch the autonomous agent and inspect meaningful outcomes.
5. **Progress:** earn attribute points, research, and new property choices through gameplay.
6. **Respec:** spend research to redistribute committed investments when changing specialization.

The sequence describes player choices, not a programmed chronology of world events.

## Property allocation as the controls

The player configures capabilities using a finite attribute-point budget. Ingenuity, power, stamina, and resilience are initial examples; perception and coordination are proposed additions when their mechanics exist. Configurable children divide a parent's investment without spending each point twice. The canonical [agent-development specification](agent-development.md) defines proposed effects, accounting, respec, and extension rules.

Property edits are local drafts until the server validates and activates them. They are not demonstrations, direct steering, neural-network weights, or proof that learning occurred. The old supervised trainer depends on player examples; retaining an initially untrained local model requires a new learning method and evidence.

All world simulation, including comparison and admin tests, remains on the server. Browser responsiveness and resumable local learning remain requirements for any replacement trainer. There is no live directional-control or replay-correction workflow in the revised player design.

## Progression and research

Gameplay grants a finite supply of attribute points and unlocks additional properties or children. Unlocking a choice does not automatically fund it. Assigned plus unspent points equals the initial grant plus verified earned grants. Research points pay for respec; assigning newly earned points is proposed to be free.

A respec changes the distribution while preserving identity, earned point entitlement, unlocks, inventory, and history. Show a server-quoted research cost and before/after capabilities; commit payment and build activation atomically. Proposed earning sources, pricing, caps, and protections for temporary energy/cargo conditions are in [Agent development](agent-development.md).

Research-funded reconfiguration remains established. The 2026-12-04 direction also places memory on a capability research tree; the wider graph, unlock costs and live research spending controls are proposed in [the exploration and research design](exploration-memory-research.md). Capability access must change actual supported observations/actions, and unsupported properties must not appear as effective investments.

## Rewards and economy

| Balance | Purpose | Status |
| --- | --- | --- |
| Attribute points | Invest in properties and sub-properties | Confirmed; starting total and award schedule open |
| Research points | Pay for respec; proposed currency for capability research | Respec implemented; memory research is established direction, with unlock pricing and controls still proposed |
| Materials or credits | Possible construction, equipment, and maintenance economy | Proposed; keep separate from attribute entitlement |

Candidate sources include levels, first-time challenges, useful work, and verified discoveries. Award live progress once from server outcomes; practice/admin results, replayed requests, and local training counters cannot award live points. The former 20-credit cargo upgrade is superseded as the progression baseline by property allocation; existing delivery rules remain simulation fixtures until explicitly revised.

Keep access to research achievable for a weak build so experimentation does not permanently trap the player. Economy inflation, contribution credit, recurring rewards, and numerical balance need testing. Monetization remains undecided.

## Multiplayer and structures

Players should have reasons to train complementary behaviors. An explorer can locate opportunities, a courier can transport materials, and a builder can improve access. One agent can change specialization over time; the details of doing so remain open.

Proposed structures include:

| Structure | Shared-world purpose |
| --- | --- |
| Shelter or charging station | Recovery and a wider operating range |
| Depot | Storage, delivery, and shared construction supplies |
| Bridge or road | Access and travel efficiency |
| Beacon | Information and coordination |
| Workshop | Material processing and equipment |
| Research station | Investigation of discoveries |

Construction should involve observable actions, materials, and work. A model can learn to choose a site, gather inputs, contribute to a project, and return for maintenance. Larger projects can accept contributions from several players' agents.

Each agent having its own home depot is now established direction. Private home inventories and explicitly permissioned shared facilities are the proposed implementation. Public infrastructure, contribution credit, land access, relocation and demolition still need detailed rules. PvP, theft, hostile destruction, and permanent agent loss are not approved requirements. A forgiving recovery model is the initial proposal.

Blueprints can introduce construction, but open invention requires a more general component system; see [world AI and invention](world-and-invention.md).

## Spectating and learning from observation

Basic observation and agent inspection are part of the V1 working baseline, with server-recorded practice traces in M0 and persistent live-world replay-to-teaching in M1. Follow-camera refinements, significant-event highlights, and social spectating remain later proposals.

Inspection should show observable facts: energy, inventory, perceived objects, available actions, and the selected action. Optional model diagnostics can show measured action scores or probabilities where the model supports them. Do not present an invented inner monologue as the model's actual reasoning.

The player can inspect a moment, revise a build draft, and compare an alternative in an isolated server scenario. Pausing pauses playback or practice; the shared world continues. Live viewing should disclose meaningful delay and reflect confirmed simulation state.

Invented structures should be rendered from their recorded geometry, components, connections, and states. Generic visual descriptions and property inspection must support unfamiliar object kinds without requiring unique artwork or limiting inventions to the initial graphical components.

The proposed neutral, abstract visual system shows an assembly's footprint at a distance and reveals parts and connections as the player zooms or inspects it. Player and admin views use the same presentation contract, with authorized fields and trusted extensions where needed. Synthetic renderer fixtures may be used before invention gameplay exists, but must be identified as display tests; see the [UI and graphics specification](ui-design.md).

Watching other players is a possible social feature, subject to visibility, private research, and hidden-location rules that have not yet been decided.

## What makes the design work

The prototype must demonstrate understandable improvement, useful variation between agents, and opportunities for cooperation. The player should understand the trade-offs of a build and its observed consequences without manipulating machine-learning internals.

An evolving world needs periods of stability and signals of major change so learned behavior remains useful. Exact pacing and the balance between calm work, discovery, and disruption must be established through playtests.
