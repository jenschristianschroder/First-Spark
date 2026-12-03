**Current briefing recovery update — 2026-12-03**

Grid v5 adds stable resource targeting, partial-load return and bounded retry for `whenBlocked: explore`. Previously stalled explore briefings can be resumed with Start. Explicit pause/return behavior and terminal practice failures remain. Learned policy values, existing instructions, earned rewards and allocation are preserved; this change does not require retraining. Historical lab v1 uses its archived controller. See [the recovery contract](lifetime-progression.md#recoverable-agent-failure). Earlier release evidence below is historical.

# Agent briefings and learning prototype

Implemented 2026-12-02; balance and learning parameters are provisional. The current revision adds progress-aware stall recovery, richer observations, measured practice checkpoints, and inspectable action history to pre-deployment instructions. It preserves property allocation, an untrained starting agent, server world simulation, Vercel/Neon hosting, and the separate OpenAI world manager. No new secret or SQL migration is required. Production release still uses the owner's GitHub approval.

## Player flow

1. Allocate the shared property-point budget and activate the build.
2. Write a briefing, or select a supported preset. Review shows exactly which objectives and conditions the server understood. Free text uses OpenAI; presets require no AI request.
3. Apply the reviewed briefing while paused. It becomes active on the next server turn. “Activate pending changes” advances that turn explicitly.
4. Optionally practice in an isolated server world. The browser learns from authoritative experience in a Web Worker. Pause after a batch, leave, and resume saved practice on the same browser; the pending batch and accepted checkpoint persist on the server. The local pointer to that session is device-specific.
5. Review measured practice results and adopt the best tested checkpoint while the source world is paused. The recommended option requires a useful improvement over the starting policy. An explicitly labeled **Adopt latest as experiment** option permits trying the latest checkpoint even without improvement; untrained deployment remains allowed. Adoption restarts the briefing from the current position and delivery total. It copies only policy parameters; energy, cargo, points, research, unlocks, and live outcomes stay unchanged.
6. Deploy and observe. Live observation uses the saved policy; it does not train automatically. Completed or stalled briefings pause normal player runs. Practice or apply another briefing to continue.

An agent can deploy before practicing, but starts with an empty Q table and can wander or stall. Point allocation and instructions do not grant trained skill. A completed return-to-depot objective at the spawn may generate no useful practice experience.

## Instruction capacity

Characters are Unicode code points after NFC normalization and trimming, not bytes, UTF-16 units, or grapheme clusters. A character budget alone is insufficient; objective and condition counts are also enforced.

| Maturity | Verified live progression | Base characters | Base objectives | Base optional conditions |
| --- | --- | ---: | ---: | ---: |
| New, level 1 | Initial state | 120 | 1 | 0 |
| Developing, level 2 | Deliver 3 resources **or** visit 24 distinct locations | 240 | 2 | 1 |
| Mature, level 3 | Deliver 15 resources **and** visit 24 distinct locations | 480 | 3 | 2 |

**Cognition → Comprehension** is a new leaf in the same finite point pool, available from the start, capped at 10 points. Each point adds 24 characters. Each complete group of 5 points adds one objective, capped at 3 total; each group of 3 adds one optional condition, capped at 4 total. There is no separate free cognitive budget. Respec uses the existing research price. A comprehension reduction is rejected if the active or pending briefing would no longer fit; shorten the briefing first.

Repeated decisions alone do not increase instruction maturity. Existing decision-based property unlocks and research grants remain separate. Practice-copy achievements cannot increase the source agent's capacity.

## Supported meaning and review

The versioned plan supports one to three ordered objectives:

- **Collect and deliver** 1–30 generic resources, default 3. Delivery is part of this objective.
- **Explore** 1–30 distinct locations, default 12. The starting location counts.
- **Return** to the depot, depositing any carried cargo.

Optional conditions each consume one condition slot: rest below a specified 10–70% energy until 90%; avoid hazard tiles; when blocked explore or return instead of the default pause; repeat the ordered objectives. Complex arbitrary conditional programs are unsupported.

Named resource types, inventions, construction, attacks, trading, communication, coordinates, time schedules, and exact movement scripts are unsupported. An unsupported or ambiguous request yields no accepted plan; no supported fragment is silently executed. Review text comes from the validated schema, not a generated promise of behavior. A ready review is stored server-side; applying a client-invented plan is impossible.

Free-text review uses direct OpenAI `gpt-6-luna` with the existing server-only `OPENAI_API_KEY`, or the existing Gateway OpenAI-only fallback. Structured output, a 25-second abort signal, no automatic retries, a 900-output-token ceiling, 20 paid review attempts per world, and 100 retained reviews per world bound this prototype. These are request bounds, not a dollar budget. Existing world-manager spending controls are separate. Cross-world/account abuse controls and consolidated spend accounting are future work. Presets remain available after the paid attempt limit.

A review reserves its request in the paused world's revision before calling the provider. Concurrent edits/start requests are rejected until completion or expiry. Provider failure preserves the existing briefing. A lost request expires after 30 seconds; its paid attempt remains counted. Model ID and token usage are retained when returned. No player text, key, or provider error payload is logged.

## Behavior and learning boundary

`game/instruction-controller.ts` turns the accepted plan into a bounded target observation: resource gathering, depot delivery, exploration, or resting. This is explicit game scaffolding. The server knows the map and selects a nearest supported target; there is no learned perception or route planner. It supplies task phase, goal-relative direction, Manhattan distance (0, 1, 2, 3, or 4+), adjacent hazards and map boundaries, energy bands (below 30%, below 90%, or 90%+), cargo bands (empty, partial, full), and legal actions to the policy. These remain bounded observations, not a learned map or full episodic memory. The scaffold is identical for blank and practiced policies.

The policy chooses among north/east/south/west/gather/deposit/rest/wait. `spark-goal-q-v2` starts with no Q entries and zero updates. Seeded random tie-breaking and exploration remove the old east-biased deterministic argmax. No pretrained checkpoint, demonstration, or hidden controller chooses the correct route. OpenAI translates language; it never chooses these actions.

Practice uses 256 server turns per batch, with fresh episodes after completion, stall, or 256 episode turns. A browser Worker applies tabular Q-learning (learning rate 0.22, discount 0.88), then submits the result. The server recomputes the same update **for validation**, accepting only a result matching its saved experience and prior checkpoint. This validates numerical provenance, not proof of where a client performed computation. Retry IDs prevent double application. The prototype caps policy size at 4,096 sparse rows and 100,000 updates. The learning submission alone permits a bounded 1.5 MB JSON request; other commands retain the 100 KB limit. Stalled episodes terminate on the failing decision, and the final sample at the explicit 256-turn practice deadline is terminal. Failed terminal outcomes cannot bootstrap hypothetical future rewards. Negative future action values propagate instead of being clamped to zero. No simulator runs in the browser.

Rewards are declared shaping signals: progress toward the current target, gathering, delivery, reaching exploration targets, and appropriate rest. Waiting, unnecessary resting, hazard entry, and depletion are penalized. This is a narrow scaffolded learner, not general intelligence or invention. Physical attributes affect the simulated actions; comprehension affects accepted briefing complexity. Neither directly modifies learned Q values.

The default UI practice run learns 24 batches; resuming an already completed session adds at least 8 more. Practice uses fixed world inputs with world AI off. Episodes vary orientation, depot/edge starts, cargo and low-energy starts while preserving the selected build and briefing. Training seeds stay below 1,000,000,000. Adoption checks owner, source world, briefing revision, build revision, world configuration version, original policy update count, and a SHA-256 signature of the source policy. Changed sources require fresh practice. Adoption is idempotent; stale or forged checkpoints cannot award live rewards.

## Measured practice and checkpoint selection

Creating practice measures the starting policy and an empty baseline on 12 deterministic validation scenarios. Their seeds are at or above 1,000,000,000 and are never used to generate learning samples. Each trial is capped at 256 turns; repeating briefings are evaluated through one full cycle. All candidates use the same properties, briefing, world settings and starting scenarios. Trial outcomes are discarded; evaluation never trains or rewards the live agent.

Every fourth accepted batch, an explicit `POST /runs/:id/practice-evaluate`, and adoption if needed evaluate the latest candidate. Pausing/finishing the browser practice loop also evaluates its final checkpoint. Results include successful trials, completed objectives, partial objective progress, resources delivered, total turns, idle turns, stalls/timeouts and energy recoveries. Idle means Wait or Rest without useful energy recovery. Best checkpoints are ordered by successful trials, completed objectives, partial progress, fewer energy recoveries, fewer failures, fewer turns, then fewer idle turns. Excess resources beyond the requested goal do not outweigh timely completion. Ties keep the earlier checkpoint; update count never determines quality.

The server retains the best checkpoint separately from the latest training policy. A later worse batch cannot overwrite it. Recommended adoption requires a useful outcome and an improvement over the starting policy. The explicit experimental option adopts the latest numerically verified policy after measuring it. Neither option accepts client-supplied evaluation results or policy values. Source changes invalidate adoption; retry handling remains idempotent. The UI shows starting/best/latest/empty-baseline outcomes and identifies which checkpoint will be adopted.

These are reused validation scenarios for checkpoint selection, not an unbiased general-intelligence benchmark. Additional untouched seeds in the regression suite test generalization within this simple generator.

## Loop detection and failure

The controller retains recent locations, best distance to its target, and non-progress decisions. A six-position window limited to two locations triggers recovery only after at least six decisions without progress. Recovery excludes Wait and unnecessary Rest whenever a safe alternative exists, samples an available alternative rather than keeping the same greedy choice, and excludes immediate backtracking only when another movement remains available. Productive gathering and requested energy recovery reset the stall count and never trigger this stationary-loop rule. If no safe alternative exists, the diagnostic says so and the agent can wait until the stall limit. After 48 decisions without progress, the agent pauses or attempts its configured fallback once for that objective. Exploration fallback tries new locations before retrying; return fallback ends at the depot with a visible review-needed state. A failed fallback eventually pauses. Rest progress and successful gather/deposit reset the stall count.

The observer displays the current objective, target, distance before/after, selected action, progress, no-progress count, selection mode, and factual working/exploring/stuck/complete state. Up to 500 immutable events per world can be inspected, filtered and exported as JSON. Legacy retained events remain visible without invented diagnostics; already-trimmed historical events cannot be recovered. No briefing, completion and stall are explicit idle reasons, not fabricated Wait choices. Idle agents do not increment decision counts or earn decision-based research. Actual chosen Rest/Wait actions still count under the existing progression rules. This is state-derived explanation, not a fabricated thought process. Agents can still fail; removing the infinite loop does not guarantee task success.

## Persistence, migration, and admin runs

Instructions, active/pending revisions, goal memory, Q values, review audit, and practice batches are persisted in Neon `runs.state` under existing owner/revision compare-and-swap. Additive catalog migration from `spark-properties-v1` to `spark-properties-v2` initializes comprehension to zero in allocations and receipts, preserving committed investments, points, research, and unlocks. Property worlds without instructions receive an empty instruction policy and pause for a briefing. Existing v1 instruction policies are archived verbatim, then replaced by an empty v2 policy because their observation keys are incompatible. Active and pending briefings, physical state, inventory, properties and earned ledgers are preserved; task memory restarts and the world pauses with an upgrade notice. Old practice sessions retain their history and archived policy, but pending old-format batches are cleared and those sessions cannot resume or be adopted. Fresh practice is required. Unknown instruction versions fail closed. Original neural checkpoints remain archived. Unknown catalogs are rejected.

Current rules are `spark-grid-v5`, instructions `spark-briefing-v2`, policy `spark-goal-q-v2`. Normal worlds stop on briefing completion or deliberate pause/return stalls; explore fallback retries within a running session. Admin simulation runs continue to the selected horizon, with completed/stuck agents idle, so simulation turns are distinct from active decisions. Copies include the source briefing, policy, and progression; goal progress starts fresh in the copied world. Pending changes must activate before copying. Fixed-policy build comparisons retain matched instructions and memory. Neither accelerated time nor world AI trains agent policies.

## Verification and limits

The reliability suite reproduces the observed 12,256-update policy bias at (7, 11), where South was unavailable and Wait had the highest remaining value. Recovery must select a safe alternative in that fixture. Tests also cover distance/boundary/energy/cargo observations, productive stationary work, terminal stalls and deadlines, negative value propagation, idle accounting, retained diagnostics, old-policy archival, stale source signatures/configuration, verified retries, checkpoint retention, and reward-preserving adoption.

A complete 24-batch API practice run for collection improved from 0/12 successful validation trials (501 idle turns) to 12/12 (2 idle turns), delivering 36 resources with no recoveries. It also completed 12/12 additional untouched trials. A high-capacity fixture matching the reported allocation (reserve 10, carrying 9, efficiency 4, comprehension 10) completed a return/collect-12/repeat briefing in 12/12 validation and 12/12 untouched trials, then retained useful behavior when practicing a changed collect-three briefing. The original separate 20-seed collection regression remains 20/20 after learning and 0/20 before learning. These are narrow reproducible results, not guarantees for arbitrary future mechanics, maps or instructions.

The complete 54-test suite, TypeScript and production build are the release checks for this revision. Reference-device interaction, long-duration performance, learning outside this generator and the six-hour 100-agent speed targets remain outstanding. Server simulation, browser learning and separate OpenAI interpretation/world management boundaries are unchanged. No new environment variable or SQL migration is required.

## Reliability release status

The reliability changes are pushed in [21d12f8](https://github.com/jenschristianschroder/First-Spark/commit/21d12f826c857f73200163996ae87285ec64d2cb). All 54 automated tests, TypeScript checks, and the production build passed. The performance and action-log components also rendered successfully with synthetic data; an authenticated browser interaction test and visual/device QA remain outstanding.

The protected [stable preview](https://first-spark-preview-jcschrod.vercel.app/) now resolves to READY deployment `dpl_7JyPGEZBCkEZ3TssC9eGRjLsmbBh`, built from the committed runtime source through the Vercel connector. The immutable URL is [first-spark-4q6mtcs8w-jcschrod.vercel.app](https://first-spark-4q6mtcs8w-jcschrod.vercel.app/). Build time was approximately 51 seconds. Follow-up checks verified HTTP 200 with database status `ready`, HTTP 401 for unsigned gameplay, HTML at the root, and JavaScript for the v2 policy and Worker. The existing Vercel Authentication setting remains enabled for all deployments. Existing GitHub-managed runtime settings were reused; no secrets or configuration were changed.

Production has not been updated with these fixes. The older pending workflow #11 targets `765a3ae` and does not contain them. A new [deployment workflow](https://github.com/jenschristianschroder/First-Spark/actions/workflows/deploy.yml) must run against the updated main branch with the production environment and owner approval; no SQL migration is needed. The following earlier release records are historical.

## Preview release evidence

[Preview workflow #10](https://github.com/jenschristianschroder/First-Spark/actions/runs/46870681214) passed all 43 tests, TypeScript, production bundling, and deployment for `765a3aef8230f252c614699691cd9f3bb564b238`. Deployment `dpl_8hCCNuNjiUfTnSYFkt3mExCihTcv` is READY at the [stable preview](https://first-spark-preview-jcschrod.vercel.app/). Follow-up checks returned database health `ready`, HTTP 401 for unsigned gameplay, and JavaScript responses for both the briefing Worker and goal-policy module. The earlier preview exposed a missing public asset allowlist entry; this revision corrects it.

The full local API check ran 24 persisted batches, accepted 6,096 learning updates, adopted the result without live rewards, and completed a three-resource delivery at turn 12 without recovery. This supplements the separate 20-seed engine regression above. Browser inspection reached the protected game's email sign-in screen. An authenticated browser playthrough and live free-text OpenAI interpretation check remain outstanding; provider behavior is covered by fixtures.

[Production workflow #11](https://github.com/jenschristianschroder/First-Spark/actions/runs/46871308971) was requested for the same runtime revision with database migrations disabled. The owner's configured GitHub approval is required. Production release of this revision is not yet confirmed by this record.
