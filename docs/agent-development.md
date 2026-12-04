# Agent development: properties, progression, and respec

**Research revision (2026-12-04):** persistent memory is a researched capability, unavailable to a new agent; private homes, partial perception and gradually revealed research support more informed planning. The [new design](exploration-memory-research.md) distinguishes proposed working state from research-gated knowledge. Current player policy/briefing behavior is unchanged until a versioned integration is implemented.

Status: confirmed player interaction direction, with the first property-allocation slice implemented on 2026-12-02. See [the implementation and provisional balance values](property-prototype.md) for the exact shipped mechanics and verification boundary. The [briefing revision](agent-briefings.md) implements bounded instructions and a narrow Q-learning prototype; invention effects and broader learning acceptance remain open; the sections below retain the wider target design.

## Confirmed direction

- Players configure one autonomous agent through RPG-style properties instead of demonstrating actions or correcting decisions.
- The agent gains access to additional properties through progression. Properties can contain configurable sub-properties.
- Players have a finite allocation budget. Increasing one investment consumes points that cannot simultaneously fund another investment.
- Additional allocation points can be earned through gameplay.
- Reconfiguring committed properties requires research points.
- Ingenuity, power, stamina, and resilience are the user's starting property examples. Other properties must have meaningful game effects.

The existing one-agent identity, initially untrained agent, server world simulation, Vercel/Neon hosting, OpenAI world manager, and accelerated admin testing remain requirements. The exact starting budget, reward schedule, property catalog, effect curves, and research prices are not yet approved balance values.

## Player loop

1. Allocate the available points and inspect the resulting capabilities.
2. Commit the build; the server activates it at a recorded turn boundary.
3. Write and review a capacity-limited briefing, activate it, and optionally learn in isolated server practice before adopting the policy and deploying.
4. Earn points and unlock property choices through verified gameplay progress.
5. Assign new points or spend research to change an existing specialization.
6. Compare outcomes in isolated server simulations before committing an expensive change.

There are no required lessons, action-labeling tasks, directional demonstration controls, or replay-correction workflow. Replays help players understand outcomes and choose a build. They do not rewrite events or require the player to supply a correct action.

## Proposed properties

These are design candidates, not implemented capabilities. Ship a property only when its effects exist and can be explained and measured. More ingenuity must not make the world AI claim an invention that the agent cannot construct or test.

| Property | Gameplay purpose | Candidate sub-properties | First useful support |
| --- | --- | --- | --- |
| Ingenuity | Explore and combine supported solutions | Experimentation: breadth of candidate experiments; synthesis: complexity of supported assemblies | Construction/experimentation; effects require a separate feasibility test |
| Power | Handle larger loads and perform physical work | Carrying strength; work output | Carrying can use the resource loop; work output needs a supported work action |
| Stamina | Sustain activity before resting | Energy reserve; energy efficiency | Maximum energy and action costs in the resource loop |
| Resilience | Limit disruption and recover from setbacks | Hazard tolerance; recovery rate | Hazard energy loss and recovery duration |
| Perception | Obtain useful environmental information | Sensing range; detail discrimination | A versioned observation/sensor system; never expose another player's private state |
| Coordination | Work effectively with other agents | Signaling; shared-task coordination | Actual communication and cooperative tasks |

Power, stamina, and resilience have direct candidates in the current simulation. Ingenuity is central to the intended invention game but currently has no honest implemented invention effect. Perception and coordination are proposed additions, not confirmed names. Do not sell points in decorative or inactive properties. Hide unsupported investments from the playable allocation screen; a roadmap may describe them separately.

Properties define capabilities and constraints. They do not command a route, select an action, guarantee success, or supply pretrained knowledge. Separate capability values from temporary conditions: stamina is an investment; current energy is world state. Resilience is an investment; an active recovery countdown is world state.

## One point budget, including sub-properties

At every progression stage:

`assigned points + unspent points = initial allocation points + earned allocation points`

The budget is fixed for a given earned total. Progression increases that total; editing a build does not. Allow unspent points and show them explicitly. Define minimum functional capabilities independently of investment so zero allocated points does not make an agent unable to move, observe, or participate at all.

**Proposed accounting:** each point is assigned once to an investable leaf. A property with sub-properties displays their sum; it does not charge the player again at the parent level. A property without sub-properties is itself a leaf. Property totals and leaf costs must reconcile exactly. Effect calculations must also avoid accidentally applying a leaf bonus twice through its parent summary.

Illustrative allocation, using an unapproved 20-point budget:

| Property | Assigned points |
| --- | --- |
| Ingenuity | 4 |
| Power | 5 |
| Stamina | 7 |
| Resilience | 4 |
| Total | 20 |

Stamina's seven points could be divided into five for energy reserve and two for energy efficiency. That is still seven points in stamina and twenty overall. This illustrates accounting; ingenuity is not yet an investable property. The first implementation uses 20 starting points across supported physical properties and comprehension.

Use data-defined stable property IDs, parent relationships, availability conditions, per-leaf limits, descriptions, and supported effect references. Display labels and layout must accommodate future properties. Numeric caps, thresholds, and diminishing returns belong to a versioned balance catalog. The renderer accepting a new label does not authorize a new simulator behavior.

## Progression and rewards

The current implementation and long-term requirements are specified in [continuing progression](lifetime-progression.md). Introductory milestones are followed by recurring mastery and useful-work research. Wait/rest no longer earn regular activity rewards; a three-research recovery floor keeps a weak active build able to move one point. Long-term depth still requires more supported choices and invention mechanics. The proposals below describe extension criteria.

Keep two distinct balances: **attribute points** expand the allocation budget; **research points** pay for respec. Materials and other existing world resources remain separate. Memory must now be unlocked through the research tree. Using the research-point balance for those unlocks is the proposed first implementation; exact costs, wider dependencies and autonomous spending controls remain open. This expands the target design without changing existing respec accounting.

Candidate point sources are levels, first-time challenges, verified discoveries, and useful contributions. Freeze a concrete schedule before implementing persistent rewards. Award each qualifying event once on the server. Repeating a completed milestone, replaying a request, running an admin test, editing local data, or performing more local training iterations must not mint live points or research.

An unlock makes a property eligible for investment. It does not award points unless the reward event explicitly includes a point grant. Unlocks should broaden viable specializations rather than automatically invalidate earlier builds. Preserve access to an affordable source of research so a weak build does not permanently prevent respec; the source and rate require balance testing.

## Proposed respec rules

- Creating the first build, editing an uncommitted draft, and assigning newly earned/unspent points are free of research cost.
- Any decrease to a committed leaf allocation is a respec, including moving points between children of the same property or returning them to the unspent pool.
- A proposed price is a fixed research fee plus a fee per point removed from its committed allocation. Count a moved point once, not once for removal and again for addition. Values remain open; provide the exact quote before confirmation.
- No-op submissions and canceled drafts cost nothing. Respec changes the distribution, not the total attribute-point entitlement.
- Show the before/after allocation, gameplay effects, points moved, research cost, and remaining balances before committing.
- The server validates ownership, unlocked properties, caps, current build revision, and affordability. Research deduction, the accepted build version, and its activation record are committed atomically and idempotently. Stale or invalid requests charge nothing.
- Activate the build at a server turn boundary. A request cannot take effect halfway through resolving an action or while an AI proposal is being committed against another revision.

Identity, earned point total, unlocks, inventory, discoveries, and model history persist through respec. Research payment does not refund earned resources or rewind the world. Reapplying an earlier build is another respec when it removes committed investments.

Proposed safeguards for current conditions: increasing maximum energy does not refill current energy; decreasing it clamps current energy to the new maximum. Reject a capacity reduction while carried cargo exceeds the new capacity and explain how to resolve it. Keep an already-started recovery's recorded completion rule instead of restarting or erasing it through repeated respec. Future equipment or in-progress construction incompatibilities need equivalent explicit rules.

## Interface

Use **World**, **Agent**, and **Progress** as the proposed player destinations. Admin remains a separate authorized workspace.

The Agent screen contains the build editor. Keep the available point count visible, with expandable property rows, plus/minus buttons, and direct numeric entry. Do not make sliders or a radar chart the only way to enter exact values. Each row explains its actual effect and shows the current and proposed result. Sub-property totals roll up visibly into the parent.

Preserve drafts locally, including when offline. Local edits are previews; only the server can spend points or research and activate a build. A reconnect must revalidate the draft against current earned points, unlocks, balance rules, and build revision. Show Draft, Pending, and Active distinctly.

Progress shows earned point history, research balance, next unlock conditions, and the source of each reward. Newly available property choices must be easy to find without forcing immediate investment. Research-funded respec opens a review sheet with an exact server quote and a single commit action. Cancellation preserves the current build.

An isolated Compare builds action uses the same world seed, policy checkpoint, progression entitlements, and rules version for each build. Report observed differences without presenting changed capabilities as proof of learned skill. Test copies never earn rewards for the live agent.

## Relationship to local learning

Property allocation replaces the player's teaching workflow; it is not itself neural-network training. Keep allocation records separate from model weights, optimizer state, experience, and checkpoints. An attribute change may alter validated simulation capabilities immediately at its activation boundary. It must not be reported as learned knowledge or secretly install a skilled policy.

The implemented replacement is an initially empty goal-conditioned Q table, trained numerically in a browser Worker from authoritative server practice. OpenAI interprets a reviewed briefing into supported objectives; it never chooses actions. Explicit server scaffolding selects target observations and rewards, while the policy learns action choices. See [Agent briefings](agent-briefings.md) for the precise algorithm, limits, and narrow regression evidence.

Do not treat that small regression as proof of general learning. The broader device, unfamiliar-task, and gameplay gates remain open. Properties, instruction capacity, and policy updates are shown separately; none is presented as evidence of the others.

## Server contract and admin testing

Maintain the authoritative property catalog/version, unlocked property IDs, point grants, research ledger, active/pending build revisions, respec receipts, and effective turn. Client-supplied totals and outcome claims have no authority. Changing a catalog requires an explicit allocation migration/refund policy; never silently invalidate a paid build.

World simulation remains on the server. Admins can create isolated scenarios with fixed builds and progression snapshots, compare builds under matched conditions, or run recorded point-award/allocation/respec interventions. Each intervention follows the ordinary eligibility, budget, and timing rules. Record failed respecs and insufficient research rather than making them free for a benchmark. Administrative fixture setup is explicitly synthetic and never modifies live entitlement.

A simulation snapshot must include builds, catalog versions, unlocks, earned/unspent points, research, policy checkpoints, pending activations, and reward-event identities. Accelerated time does not invent player allocations or generate local model learning by itself. Existing 100-agent 100x fixed-input and 10x fresh-world-AI targets remain targets; rerun equivalence/performance checks for any rules changed by properties.

## Implementation sequence and open design work

1. Define versioned effects for supported properties, neutral base capabilities, caps, point/research rewards, and exact respec prices. Retain unsupported invention/social properties as documented future work.
2. Replace the player demonstration interface with the build editor, server entitlement/activation contract, and observable capability effects. Preserve the earlier prototype as implementation history rather than current UX guidance.
3. Add verified progression and property unlocks, exact-once rewards, quoted respec, and matched build comparisons.
4. Extend and validate the implemented briefing/learning prototype across broader tasks and reference devices before claiming formal acceptance.
5. Extend properties as construction, experimentation, sensing, and cooperation gain real supported mechanics.

Starting points, the first recurring reward schedule, diminishing effects and respec prices are implemented provisional values; their long-term balance and the broader learning/evaluation protocol remain open. The player interface choice is resolved: property allocation replaces demonstrations.
