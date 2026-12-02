# Game design

Status: concept design with V1 baseline, updated 2026-12-02. See [decisions and open questions](decisions.md) for established requirements and proposals. The [V1 behavior specification](v1-specification.md) narrows this longer-term direction into testable milestones.

## Player promise

Train one small intelligence, give it opportunities, and watch it develop a place in a world shared with other players' agents.

The central satisfaction is recognizing the effect of your teaching: an agent avoids a previous mistake, cooperates successfully, completes a difficult job, or discovers a useful construction. The world provides new circumstances in which those learned behaviors matter.

The setting is undecided. References to robots, settlements, charging, rivers, or workshops are illustrative, not commitments to a particular fiction. Simple graphics that support growing complexity and agents' inventions, with a native-feeling interface, are established direction. The [UI design](ui-design.md) proposes the presentation and navigation details.

## One persistent agent

Each player has one agent with a continuing identity, progression, inventory, and history. The proposed deployment rule permits one active model version for that agent at a time.

Every new player agent starts untrained: new model weights and no teaching examples or pretrained strategy. The engine provides action meanings and legal-action checks, while the player teaches useful action selection. V1 initially proposes a reactive policy; persistent recurrent memory is deferred.

Players may keep earlier model checkpoints and train a candidate version while the current version remains deployed. These are versions of the same agent's behavior. Training simulations do not produce additional live agents or world income.

Publishing a candidate replaces the active policy at a safe simulation boundary. Restoring an older policy does not rewind resources, research, location, or other world history.

Structures can supply storage, shelter, and machinery. Additional independently trained workers or a player-controlled colony are outside the current one-agent direction.

## Proposed play loop

1. **Observe:** inspect live activity, earnings, discoveries, and selected replays.
2. **Teach:** demonstrate a behavior or correct a decision in an isolated practice world running on the server.
3. **Practice:** train a candidate model on the device, upload its weights, and evaluate it on varied server-run scenarios.
4. **Deploy:** publish the candidate as the agent's active model.
5. **Participate:** the agent acts alongside other players' agents while the shared world evolves.
6. **Progress:** use earned resources and research to unlock new capabilities and teaching opportunities.

The sequence describes a player's interaction with the game. It does not prescribe a sequence of world events.

## Training as the controls

The V1 working method uses demonstrations and corrections; interface usability remains a prototype question. The proposal combines:

- **Demonstrations:** send actions to an agent in a server-hosted practice world to obtain observation/action examples.
- **Replay corrections:** select a past decision and demonstrate an alternative in a separate scenario reconstructed on the server.
- **Varied practice:** train locally on collected examples and evaluate the resulting policy in server simulations with different layouts, resource distributions, and other-agent behaviors.
- **Version comparison:** compare a candidate with the deployed policy before publishing it.

Correcting a replay creates training material; it does not change the recorded event. Outcomes from practice are hypothetical and should be labeled accordingly.

All world simulation runs on the server, including practice and admin testing. The browser supplies controls, renders server-confirmed activity, and trains the model. Offline model training can use saved examples, but producing new simulated experience requires a server connection.

Start with short, interruptible sessions and save checkpoints. Ordinary phones, interrupted sessions, and limited battery are part of the target experience. Training time, model size, and useful learning within that budget remain unmeasured.

More advanced reward configuration, preference comparisons, and autonomous experimentation are candidates for later work. Their effectiveness and accessibility are not yet established.

## Progression and research

Research unlocks capabilities; training determines how the agent uses them. Proposed examples are:

| Branch | Capability progression | New teaching opportunity |
| --- | --- | --- |
| Perception | Resource recognition, hazard sensing, terrain information | Identify opportunities and interpret danger |
| Memory | Recent observations, remembered places, route information | Revisit useful locations and avoid repeated mistakes |
| Tools | Carrying, specialized equipment, construction | Choose tasks and use equipment effectively |
| Communication | Read signals, send signals, share observations | Ask for help and respond to other agents |
| Experimentation | Join materials, connect components, measure results | Discover and reproduce useful arrangements |

These are example branches, not a finalized tree. Research dependencies, costs, level requirements, specialization limits, and respec rules are open.

Capability access must be reflected in the agent's actual observations and permitted actions. A locked sensor should not silently supply information to the model. New capabilities should come with practice opportunities and checks for regression in existing skills.

## Rewards and economy

The original direction allows income from activity to support progression. The starting proposal distinguishes:

| Reward | Example source | Example use |
| --- | --- | --- |
| Materials or credits | Deliveries, production, completed work | Construction, equipment, maintenance |
| Research knowledge | Discoveries and demonstrated challenges | Capability research |
| Trainer XP | Learning milestones and achievements | Levels, regions, training tools |

These currencies and their exchange rules are not decided. Training credits remain an option, but counts of training iterations performed on a player's device cannot be treated as a trustworthy competitive limit. Server-run evaluations or other server-delivered services are possible uses for such credits.

For the V1 pilot only, the proposed minimum is one credit per deposited resource unit and one player-selected cargo-capacity upgrade. The V1 specification supplies the initial costs and recovery rules; the broader currency and research designs remain open. Admin simulations must label whether player purchases and model deployments are absent, recorded, or performed manually.

Basic practice should be generous enough to encourage experimentation. Rewards should recognize measured useful outcomes, with accounting that prevents duplicate payouts. Construction counts or novel names alone are weak evidence of value.

Currency sources, sinks, upkeep, offline earning limits, and protections against self-dealing require economy design. Real-money trading and monetization have not been selected.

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

Ownership, shared permissions, public infrastructure, contribution credit, land access, and demolition rules need explicit design. PvP, theft, hostile destruction, and permanent agent loss are not approved requirements. A forgiving recovery model is the initial proposal.

Blueprints can introduce construction, but open invention requires a more general component system; see [world AI and invention](world-and-invention.md).

## Spectating and learning from observation

Basic observation and agent inspection are part of the V1 working baseline, with server-recorded practice traces in M0 and persistent live-world replay-to-teaching in M1. Follow-camera refinements, significant-event highlights, and social spectating remain later proposals.

Inspection should show observable facts: energy, inventory, perceived objects, available actions, and the selected action. Optional model diagnostics can show measured action scores or probabilities where the model supports them. Do not present an invented inner monologue as the model's actual reasoning.

The player can save a moment as a training scenario and teach an alternative. Pausing pauses playback or practice; the shared world continues. Live viewing should disclose meaningful delay and reflect confirmed simulation state.

Invented structures should be rendered from their recorded geometry, components, connections, and states. Generic visual descriptions and property inspection must support unfamiliar object kinds without requiring unique artwork or limiting inventions to the initial graphical components.

The proposed neutral, abstract visual system shows an assembly's footprint at a distance and reveals parts and connections as the player zooms or inspects it. Player and admin views use the same presentation contract, with authorized fields and trusted extensions where needed. Synthetic renderer fixtures may be used before invention gameplay exists, but must be identified as display tests; see the [UI and graphics specification](ui-design.md).

Watching other players is a possible social feature, subject to visibility, private research, and hidden-location rules that have not yet been decided.

## What makes the design work

The prototype must demonstrate understandable improvement, useful variation between agents, and opportunities for cooperation. The player should have enough information to teach without needing to understand machine learning internals.

An evolving world needs periods of stability and signals of major change so learned behavior remains useful. Exact pacing and the balance between calm work, discovery, and disruption must be established through playtests.
