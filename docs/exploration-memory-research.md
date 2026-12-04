# Private homes, exploration, memory and research

Design revision recorded 2026-12-04. This is the next product direction, not an implemented feature or a claim about the current preview. The existing bot simulations use one shared depot, a small fully known map and outcome memory from birth. Those assumptions are superseded for the next world model; historical experiments retain their original rules.

## Direction and proposed defaults

| Area | User direction | Proposed first implementation |
| --- | --- | --- |
| Home | Every agent has its own home depot | One owned starting depot with private storage, processing access and a recoverable place of safety |
| World | A much larger playing field with unknown terrain | A connected, seeded world made of regions; local perception, separated home areas, and regions that can be added without resetting agents |
| Exploration | Agents may venture out and encounter others | Exploration competes with local security and investment; encounters arise from movement and overlapping interests |
| Memory | Store insights about the world, progress, ambitions and other relevant information; memory requires research and is unavailable initially | Gate persistent learned facts, experience estimates and remembered ambitions behind an early memory capability |
| Research awareness | Some prior research knowledge; possibly only the first level at the start | Show the initial tier and reveal immediate follow-on choices as research or discoveries justify them |
| Planning | Agents learn about research paths and make longer-term decisions as they progress | Build planning depth from retained evidence and known dependencies; keep survival and prosperity as enduring drives |

The ownership direction, larger unknown world, research-gated memory and progressively more informed decisions are established requirements. Exact world size, sensing distances, costs, memory capacity, starter catalogue and research-control policy below remain proposals. No additional human players are needed: the owner continues to test with bots.

## A home establishes individual agency

Each agent deposits into and pays from its own storage. A neighbour's materials do not become available merely because the neighbour is nearby. Station upkeep, processing, experiments and repairs must name the paying inventory and validate ownership. The existing anonymous communal balance is not carried into this mode.

A home provides a stable starting reference, storage and a route out of temporary setbacks. Proposed initial rules protect home supplies from theft and avoid permanent loss of the agent. This does not approve PvP, hostile destruction or territorial exclusion around the entire home region. Exact land rights and later relocation remain open.

Shared facilities may still exist, but contributions, use permissions and credit must be explicit. Encountering another agent does not automatically reveal its inventory, research or memories. Initially, agents can observe presence and public activity. Communication, voluntary exchange and shared knowledge can become later researched capabilities; they are not prerequisites for shipping private homes.

Homes should begin with viable local opportunities. Compare home areas by access, travel costs and risks, rather than assuming an equal global material total gives every agent an equal start. Separate material ownership from access to unowned natural deposits: nearby deposits are not automatically private property.

## Space creates meaningful choices

The agent's usable observations contain only what its senses currently reveal and what its unlocked memory retains. It cannot query unseen resources, other agents' positions or hidden terrain through a global planner helper. Administrative world truth and an agent's perceived world are separate views.

The larger world should support local gathering, journeys beyond the home area, distinct resource and hazard distributions, and possible encounters. World size and starting spacing should be calibrated against travel costs and encounter frequency. Enlarging the display without restricting knowledge does not satisfy exploration.

Proposed representation: stable seeded regions with persistent identities, generated or activated as exploration reaches them. Previously visited regions must retain changes, depletion, construction and history. A test horizon ends an experiment, not the world's identity. The first release can bound the playable extent while retaining an expansion path; exact dimensions and throughput budgets require measurement.

Unknown terrain, currently visible terrain and remembered terrain must be distinguishable. Remembering where a deposit was does not reveal its current stock. The agent must revisit, observe an update or receive permitted communication before treating old information as current.

## What “no memory at the start” means

The proposed distinction is between minimal working state and persistent learned knowledge. An agent needs enough working state to complete a short action and remain functional before it can research memory.

| Information | Available initially? | Boundary |
| --- | --- | --- |
| Identity, current body state, carried materials and current capabilities | Yes | Authoritative present state, not an acquired recollection |
| Enduring drives: survival, security and prosperity | Yes | Motivations, not a pretrained solution strategy |
| Current perception and a short active intention | Yes, proposed | No retained world map or history of completed plans |
| Own-home reference or homing cue | Yes, proposed | Supports returning home; reveals no surrounding terrain or safe route |
| Initial research catalogue and completed unlocks | Yes, proposed | Starting affordances and progression entitlement, not prior experience |
| Remembered resource locations, routes and encounters | No | Requires memory research and an observation the agent actually made |
| Retained outcome estimates and insights from past experiments | No | The current needs-bot plan memory must become gated, rather than silently remaining active |
| Durable ambitions, supporting evidence and multi-stage plans | No | Become possible through memory and later planning capabilities |

A newly created player agent still starts untrained. Knowing that an action or research choice exists does not supply successful behavior. Before memory unlocks, the new bot prototype may use explicitly identified reactive needs rules and short task state; that is not a learned player policy. Any player-learning integration must define how persistent policy state relates to the memory gate and test that it cannot hide a map or experience store behind another name. Existing player Q-policy checkpoints are not automatically reinterpreted, wiped or replaced by this design document.

The server may retain accounting, safety and diagnostic history from the beginning. That history is not an agent-accessible knowledge source. Unlocking memory must not retroactively import observations the agent failed to retain. It begins recording permitted experience from the unlock boundary onward.

Memory research must be reachable through useful local activity with the starting capabilities. It must not depend on remembering a distant resource, following an unrevealed research path or already possessing memory. Choosing to remain a capable local specialist should remain viable.

## Knowledge that can influence decisions

Proposed knowledge entries contain a subject, a measured observation or explicitly identified inference, its source, observation turn, relevant location and confidence. Examples include a known material source, a costly crossing, an observed neighbour, a useful technique, or the evidence behind a chosen ambition. Stale observations retain their age and uncertainty.

Research unlocks the memory capability. Further research and RPG investment can improve capacity, retention, spatial detail, consolidation and use in planning. These effects must be supported before becoming investable properties, and attribute points retain their zero-sum allocation rule. Exact baselines and costs remain open.

Long-term storage is bounded: retain relevant facts and summaries, consolidate repeated observations, and let low-value details leave active memory according to explicit rules. Completed research, earned property entitlement and identity are not erased when a fact is forgotten or an allocation changes. Respec cannot grant unseen knowledge or rewrite what actually happened.

Ambitions remain grounded in survival and prosperity. For example, an agent may want reliable access to a material it lacks, or a safer operating range. It can choose research, equipment, exploration or cooperation as a means. Store why the ambition was selected, the evidence supporting it, progress and reasons to revise it. Display those records, not an invented inner monologue. A secure agent remains allowed to rest.

## A research frontier, not an omniscient checklist

Proposed visibility rules:

1. Start with a small known first tier. Each known option describes its supported benefit, known prerequisites and costs. Memory is an early reachable option.
2. Distinguish **known**, **available**, **in progress** and **completed**. Knowing a node exists does not unlock or pay for it.
3. Completing a node reveals immediate follow-on choices; relevant observations or tested discoveries can expose another branch. Undiscovered parts are not supplied to the planner as hidden context.
4. Longer-term planning uses the visible frontier and retained evidence. Before a later branch is revealed, it cannot be an exact target in a secret optimal plan.
5. New branches must refer to implemented capabilities and accountable costs. The OpenAI world manager may expose supported opportunities; it cannot invent functioning mechanics by naming them.

Illustrative memory progression, not a frozen tree: basic retained notes, spatial knowledge of landmarks, consolidation of related experiences, and planning across known dependencies. Sibling paths could improve perception, materials, travel or communication. The actual graph and naming require a useful-effects prototype; a finite illustrative chain is not the years-long endgame.

Proposed research agency: an agent chooses among known affordable research options in pursuit of its drives and a player-set direction or budget. The player continues to configure properties. Autonomous capability research must not silently authorize respec of the player's build; that still follows the existing quoted, player-accepted transaction. Define the live research spending controls before enabling them for Spark. Simulated bot research budgets can be explicit in the next isolated experiment mode.

## UI implications

Use the existing neutral map and inspector. The own-agent view shows its home, current perception, what it actually knows and the current intention. Unseen cells and remembered observations remain distinct from authoritative admin information. Inspecting another agent shows only permitted public state.

The research view shows the known frontier, actual benefits, prerequisites, costs and active investment. The memory view starts locked with a readable unlock condition. After unlocking, it shows retained facts, confidence/age, evidence and active ambitions. It must not fill a locked memory panel with an already functional hidden journal.

The admin can compare world truth with one agent's perception and memory. That distinction is essential for explaining exploration, forgotten routes and incorrect expectations. Existing diagnostic logs remain available for validation without becoming free knowledge for the agent.

## Proposed next milestone and evidence

First implement an isolated successor to lab v3 with private home inventories, a larger partially observed world, a small progressively revealed research graph and the first memory capability. Keep social behavior to encountering and observing other bots until shared permissions and communication are implemented. Add richer planning only after retained knowledge demonstrably changes behavior.

Validate the following before broadening the system:

- Every agent can bootstrap maintenance and first-tier research from its home area; memory has no circular prerequisite.
- Storage and research costs conserve resources and respect ownership under contention.
- An agent cannot act on unseen resources or another agent's private knowledge.
- Before memory unlocks, finished-task facts and outcome estimates are unavailable; after unlock, only new permitted observations enter memory.
- Remembered information can become stale; inspection and decisions distinguish recollection from current observation.
- Matched runs demonstrate whether memory improves revisits, wasted travel, safe returns and access to opportunities, rather than merely adding a larger counter.
- Research spending and revealed paths differ for explainable reasons; alternative capabilities remain useful, and no-respec or physically weak builds are not permanently trapped.
- Larger-area tests measure travel, encounter rate, useful discoveries, time blocked by unavailable opportunities and continuing progression, separately from deliberate rest.
- Replay remains deterministic across server batches, and region/knowledge/report growth stays within explicit budgets.

Retain the lessons from lab v3: distinguish a useful plan blocked by contention from an intrinsically poor strategy, and do not count every idle reassessment as meaningful cognitive progress. Private depots change contention; they do not eliminate competition for natural deposits or the need for honest learning feedback.

All simulation remains on Vercel with Neon persistence. The existing OpenAI world-manager boundary, one human tester, admin acceleration, generic graphics, historical-report preservation and production approval requirement remain in force. Runtime migration, final balancing and player-policy adoption are future implementation work, not changes made by this revision.
