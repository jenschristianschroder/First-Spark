# Technical architecture

**Bot experiment implementation (2026-12-03):** private bot series now use Vercel Workflow 5 for durable bounded batches and Neon for canonical state/reports, with execution tokens, sequence checks and revision-conditional commits. Existing player and OpenAI admin runs retain their bounded runner. See [the implemented solo test contract](bot-simulations.md); no other human participants are required.

Status: proposed architecture, updated 2026-12-02. The M0 implementation runs on the agreed Vercel and Neon stack; see [implementation status](implementation-status.md). The broader architecture below remains a proposed staged design; performance and scale are unmeasured. Use the [V1 behavior specification](v1-specification.md) and [acceptance matrix](acceptance-matrix.md) as explicit inputs to milestone-specific technical design.

## Responsibilities

| Component | Proposed responsibility |
| --- | --- |
| Mobile web app / PWA | Property allocation drafts, capability previews, world viewing, progression, quoted respec, and account UI |
| Local training worker | Browser Worker applies Q-learning to authoritative server experience; server verifies checkpoint updates; keep policy and build records separate |
| Admin console and APIs | Authorized world configuration, activation history, simulation controls, and run comparisons |
| Vercel application | Authenticated allocation/respec commands, reward/unlock validation, model upload validation, server comparisons, activation, and world views |
| Vercel simulation jobs | Server execution of all live worlds, isolated practice/evaluation worlds, and accelerated admin runs, including policy inference, action resolution, and outcomes |
| OpenAI world-manager jobs | Request structured OpenAI proposals from state and history; the server validates and atomically commits permitted developments |
| Neon Postgres | Persistent identities, model metadata, deployments, world state, progression, and event accounting |

The initial [OpenAI implementation](openai-world-manager.md) uses server-only AI SDK calls, Gateway OIDC or direct OpenAI authentication, validated operations, and Neon audit records.

M0 uses Next.js, Neon Auth, pooled Postgres connections, a small JavaScript neural network, and an SVG descriptor renderer. Model weights are stored in Neon. Durable work dispatch (including Vercel Queues), larger model storage, and the later shared-world renderer remain design decisions.

```mermaid
flowchart TD
    Phone["Phone web app and local trainer"] -->|"Build requests and model weights"| API["Vercel application"]
    API -->|"World views and replays"| Phone
    API <-->|"Read and validate writes"| DB["Neon state and history"]
    API -->|"Authorized run requests"| Jobs["Scheduled and queued work"]
    Jobs --> Sim["Server world simulation and policies"]
    Jobs --> World["OpenAI world manager"]
    Sim <-->|"State and outcomes"| DB
    DB -->|"Snapshot and relevant history"| World
    World -->|"Development proposals"| Sim
```

All browser access to canonical state goes through authorized application endpoints. World simulation is server-side from M0, including practice, candidate evaluation, and accelerated admin testing. The browser renders confirmed states and may interpolate presentation; it does not advance world rules or compute authoritative gameplay outcomes. The arrows summarize logical responsibilities rather than prescribing individual services or connections.

## Client presentation contract

The [UI and graphics specification](ui-design.md) defines adaptive player/admin views and an abstract visual system that is not tied to a fixed gameplay-type or artwork catalog. Keep simulation entities separate from a versioned declarative presentation envelope: stable identity, authorized geometry and properties, meaningful relationships, and a fallback footprint/summary. New entity kinds using supported descriptors should display without dedicated artwork or type-specific client changes.

Use trusted versioned adapters for new presentation needs, including overlays, inspection sections, and actions. Unsupported schema or geometry must remain identifiable through a bounded fallback; it must not crash the world view or imply unsupported behavior. Validate geometry/complexity and filter all visuals and inspection data by viewer permissions. Descriptors are data, never arbitrary client code.

Choose rendering technology, transport, compatibility rules, and numeric budgets during technical design against UI09–UI12 and the synthetic R0–R2 visual fixtures. On-device training must not block navigation and input feedback. Camera animation, update sampling, and reduced visual detail remain independent of authoritative server time.

## Attributes and local learning

[Agent development](agent-development.md) replaces manual demonstration/correction as the intended player interaction. A build is a versioned allocation of server-earned points; it is not a model checkpoint. Keep catalog definitions, point entitlement, research, unlocks, current/pending build revisions, and activation turns separate from weights, experience, optimizer state, and model versions.

The browser edits resumable allocation drafts and previews declared effects. The server validates point conservation, leaf/parent accounting, supported effects, unlocks, caps, ownership, and current revision. A respec command atomically spends its quoted research amount, commits the build and receipt, and schedules the activation boundary. Idempotent retries cannot deduct research twice; stale or invalid commands spend nothing. Reward grants have unique server event identities. Practice/admin ledgers never fund the live agent.

The initially untrained agent now uses an empty `spark-goal-q-v2` table. [Agent briefings](agent-briefings.md) specifies its server target/reward scaffold, supported objectives, browser Worker learning, server recomputation for numerical validation, separate matched performance trials, best-checkpoint retention, persistence, archived-policy migration, and source-revision/signature checks. The original supervised neural trainer remains historical. Attribute configuration does not train the policy.

Practice batches and pending experience persist in Neon; closing the browser may interrupt local learning but cannot advance the live world or lose an accepted batch. Resume requires an active browser. The OpenAI interpreter translates language once into bounded data, separately from both world management and learned action selection. This implemented prototype is narrower than the proposed general model-artifact contract below.

A build activation changes authorized future capabilities; it preserves model history and current world state under explicit compatibility rules. Compare builds using a fixed policy/checkpoint and matched scenarios to isolate attribute effects; measure policy learning separately. Record both build and model versions in observations, runs, outcomes, and replays.

## Versioned model contract

Proposed model-version records include the architecture identifier, observation/action schema version, required capabilities, weight artifact reference or bytes, checksum, training provenance, and evaluation results.

Uploads should contain weights for supported architectures. Validate tensor shapes, numeric values, size, required capabilities, and inference resource limits. A player's model is not arbitrary uploaded application code.

Keep normalization, permitted memory, action interpretation, and capability masks consistent between training and server execution. Check browser/server inference agreement with a defined numerical tolerance and deterministic test cases.

The server supplies authorized observations and rejects unavailable actions. Local training metrics and client-supplied reward claims do not award world income. Training provenance can help the player understand a version, but cannot prove how much compute was used on a device.

## One active deployment

The data model should enforce one agent per player and one active deployment per agent. A model version is an immutable behavior artifact; its activation is a separate state change.

Proposed publishing flow:

1. Upload and validate a candidate version.
2. Verify compatibility with the agent's capabilities and current simulation version.
3. Schedule activation at a defined region-turn boundary.
4. Record the active version in the authoritative deployment state.
5. Include the version in subsequent events and replays.

Reactivating an older policy changes future behavior only. Inventory, research, outcomes, and location remain current. V1's reactive policy has no recurrent state to migrate; any later recurrent policy requires an explicit memory initialization and migration contract.

## Advancing the shared world

The V1 working baseline uses discrete one-second logical turns and bounded work per region, with a normal target pace of one turn per wall-clock second. The browser can animate between confirmed states. The acceptance matrix proposes viewer-delay limits; pacing and thresholds remain subject to measured revision.

A proposed region update reads a consistent state version, builds each agent's observations, evaluates its policy, collects actions, resolves interactions, and commits the resulting state and reward ledger. Conflict resolution must avoid systematically favoring processing order.

Vercel Queues is a candidate for dispatching work. Delivery can repeat and ordering is not strict, so the database must enforce the region's expected version and the identity of each committed turn. An atomic commit should cover state changes, reward entries, and durable records of follow-up work. Retries must not produce duplicate rewards, developments, or deployments.

Use a scheduled recovery process to redispatch due or stalled regions. Persist pending work before relying on its delivery, so a crash after a state commit does not permanently stop progression. Do not rely on process memory or a forever-running timer as the world clock.

Keep model generation outside database locks. Apply world-AI proposals only after checking their preconditions against current state; see [world AI and invention](world-and-invention.md).

## Admin configuration and accelerated runs

Admins must be able to manage AI world parameters and test the game in accelerated simulations. Expose a playtest view for observing activity, inspecting agents and events, changing settings, and comparing runs. The proposed controls and boundaries are described in [administration and accelerated simulation](admin-and-simulation.md). Live multiplayer acceleration is deferred beyond this test-mode scope.

Separate logical simulation time from wall-clock scheduling from the first prototype. Normal and accelerated execution reuse the same simulation engine and logical turn length. Process bounded batches of consecutive turns, checkpoint between jobs, and schedule further work while within the run's horizon and budget. Do not rely on one long-running request or skip agent actions to achieve a speed label. Pause and stop take effect at a committed turn boundary. Measure achieved speed; the preferred hosting stack does not establish an attainable multiplier.

Configuration is versioned, validated, and activated at a turn boundary through server-authorized admin APIs. Record the administrator, before/after values, and effective turn. Include the active configuration version in turns and world-AI proposals. Restore older settings by activating a new version referencing them; committed history remains intact.

The proposed first runner creates isolated worlds from consistent snapshots. Scope state, deployments, events, jobs, and reward ledgers to a world or run identifier, with access checks that prevent test workers from writing live records. Each snapshot retains the rules, configuration, agent/model/build/catalog versions, point entitlement, research, unlocks, reward identities, logical clock, and pending work needed to resume. One live deployment per player remains the rule; simulation copies are scoped to their test run.

Schedule gameplay intervals, including world-AI evaluations, in logical time. Enforce operating budgets and request limits in wall-clock time. Fresh-AI runs wait or pause when required generation cannot keep pace; they must not silently reduce AI cadence. Recorded-proposal and fixed-scenario modes are explicitly labeled alternatives with different evidence limits. Persist generated inputs and resolved outcomes because a random seed alone does not guarantee reproducible external AI generation.

Keep intervention mode separate from world-AI mode. A scheduled player-command script may reference existing trained checkpoints and request purchases under the ordinary rules; it cannot fabricate training, capabilities, or rewards. The proposed V1 failure contract records an AI timeout/rejection as an explicit no-change failure, with admin tests pausing by default; failed evaluations disqualify a nominal fresh-AI benchmark.

## Proposed persistent records

These are conceptual entities, not a finished SQL schema.

| Record | Purpose |
| --- | --- |
| Players and agents | Account ownership, the single agent's identity, and current progression |
| Model versions and deployments | Immutable policies, compatibility, and the active-version history |
| Property catalog and builds | Versioned effects, parents/children, limits, active/pending allocations, and effective turns |
| Attribute grants and research ledger | Unique earned-point events, research balance, respec quotes/receipts, and idempotent spending |
| Regions and turns | Authoritative state version, logical time, and work coordination |
| World entities and components | Positions, properties, ownership, structure assemblies, and connections |
| Development proposals | Generated changes, preconditions, validation, and acceptance status |
| World events and reward ledger | Committed outcomes and uniquely accounted rewards |
| Research and discoveries | Capability unlocks, contributions, designs, and validation conditions |
| Replay checkpoints and events | Reconstructable history under known rule and model versions |
| World configurations and admin changes | Versioned parameters, validation, actor, change history, and effective turn |
| Simulation runs and snapshots | Isolated world identity, starting state, versions, logical time, requested/achieved pace, status, budgets, and results |

Keep credentials on the server and enforce ownership and visibility at every account-facing boundary. A separate object store may be appropriate for model artifacts and large replay payloads; its choice is still open. Small artifacts can be evaluated for database storage during the prototype.

For Vercel Fluid compute, current Neon guidance recommends standard Postgres TCP connections with pooling. Select a driver and lifecycle management after the application runtime is chosen, and place simulation compute near the database.

## Spectating and replays

Send each spectator only authorized state and events for the area being viewed. Start with a simple update transport appropriate to the measured pacing; select polling, streaming, or another transport on evidence.

The browser renders confirmed states and interpolates presentation. Meaningful latency should be visible. Pausing a replay does not pause the authoritative simulation.

Replay data must retain enough state, events, model versions, and rule versions to explain actual outcomes. If exact replay cannot be guaranteed across runtime differences, record the resolved actions and outcomes rather than recreating them by running an updated model.

Turning a replay into practice creates a separate server-hosted scenario. The browser receives only permitted observations and training examples, not an unrestricted world snapshot. Protect other players' hidden state and label alternative outcomes as simulated.

## Scaling and observability

The proposed scaling unit is a region with bounded population and work. A larger connected world would require partitioning and explicit, duplicate-safe handoffs for traveling agents. Cross-region travel is deferred until a single region is reliable.

Measure inference time, simulation time, database writes, queue delay, AI-generation cost, replay storage, and cost per active agent-day. Count deployed agents as active workload even if their players are offline.

For accelerated runs, also measure simulated time per wall-clock second, achieved versus requested pace, checkpoint recovery, and cost per simulated agent-day. Report fresh-AI and fixed-input benchmarks separately.

Massive multiplayer is not a demonstrated property of this architecture. Keep the simulation library independent of request handlers so a different worker runtime can be introduced if measured cost, latency, or sustained load requires it.

The confirmed initial benchmark population is 100 agents, targeting 100x fixed-input and 10x fresh-AI execution. The acceptance matrix proposes a six-hour logical horizon, end-to-end timing, one attached admin viewer, and separate cost reporting. Size no production capacity or service commitment from these target values alone.

## Technical references

References reviewed during design on 2026-12-01. Verify relevant APIs again when implementing against chosen package versions.

- [TensorFlow.js model training](https://www.tensorflow.org/js/guide/train_models)
- [TensorFlow.js platforms and backends](https://www.tensorflow.org/js/guide/platform_environment)
- [Browser page lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)
- [Vercel Functions limits](https://vercel.com/docs/functions/limitations)
- [Vercel Queues](https://vercel.com/docs/queues)
- [AI SDK structured output](https://vercel.com/docs/ai-gateway/modalities/text-generation)
- [Connecting Neon from Vercel](https://neon.com/docs/guides/vercel-connection-methods)


## Persistent-world experiment extension — 2026-12-03

Lab v2 adds versioned world renewal, useful-work/mastery progression and opt-in paid reference-bot build reviews. Legacy lab v1 retains its controller and reward semantics. Histories are compacted with preserved entitlement totals and monotonic revisions; logical time and cumulative world progress survive session boundaries. Unlimited experiment pace still uses bounded Workflow steps and revision-checked Neon saves. Runtime budget extensions are separate from immutable mechanics configuration. See [the precise lifetime contract](lifetime-progression.md). No new database schema or credential is required for this slice.
