# Agent briefings and learning prototype

Implemented 2026-12-02; balance and learning parameters are provisional. This revision adds the requested pre-deployment instructions and fixes the fixed-policy east/west loop. It preserves property allocation, an untrained starting agent, server world simulation, Vercel/Neon hosting, and the separate OpenAI world manager. No new secret or SQL migration is required. Production release still uses the owner's GitHub approval.

## Player flow

1. Allocate the shared property-point budget and activate the build.
2. Write a briefing, or select a supported preset. Review shows exactly which objectives and conditions the server understood. Free text uses OpenAI; presets require no AI request.
3. Apply the reviewed briefing while paused. It becomes active on the next server turn. “Activate pending changes” advances that turn explicitly.
4. Optionally practice in an isolated server world. The browser learns from authoritative experience in a Web Worker. Pause after a batch, leave, and resume saved practice on the same browser; the pending batch and accepted checkpoint persist on the server. The local pointer to that session is device-specific.
5. Adopt the practiced policy while the source world is paused. Adoption restarts the briefing from the agent's current position and delivery total. It copies only policy parameters; energy, cargo, points, research, unlocks, and live outcomes stay unchanged.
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

`game/instruction-controller.ts` turns the accepted plan into a bounded target observation: resource gathering, depot delivery, exploration, or resting. This is explicit game scaffolding. The server knows the map and selects a nearest supported target; there is no learned perception or route planner. It supplies goal-relative direction, phase, adjacent hazards, and legal actions to the policy. The scaffold is identical for blank and practiced policies.

The policy chooses among north/east/south/west/gather/deposit/rest/wait. `spark-goal-q-v1` starts with no Q entries and zero updates. Seeded random tie-breaking and exploration remove the old east-biased deterministic argmax. No pretrained checkpoint, demonstration, or hidden controller chooses the correct route. OpenAI translates language; it never chooses these actions.

Practice uses 256 server turns per batch, with fresh episodes after completion, stall, or 256 episode turns. A browser Worker applies tabular Q-learning (learning rate 0.22, discount 0.88), then submits the result. The server recomputes the same update **for validation**, accepting only a result matching its saved experience and prior checkpoint. This validates numerical provenance, not proof of where a client performed computation. Retry IDs prevent double application. The prototype caps policy size at 1,500 rows and 100,000 updates. No simulator runs in the browser.

Rewards are declared shaping signals: progress toward the current target, gathering, delivery, reaching exploration targets, and appropriate rest. Waiting, unnecessary resting, hazard entry, and depletion are penalized. This is a narrow scaffolded learner, not general intelligence or invention. Physical attributes affect the simulated actions; comprehension affects accepted briefing complexity. Neither directly modifies learned Q values.

The default UI practice run learns 24 batches; resuming an already completed session adds at least 8 more. Practice uses fixed world inputs with world AI off. Adoption checks owner, source world, briefing revision, build revision, and original policy update count. Changed sources require fresh practice. Adoption is idempotent; stale or forged checkpoints cannot award live rewards.

## Loop detection and failure

The controller retains recent locations, best distance to its target, and non-progress decisions. A six-position window limited to two locations triggers exploration and excludes the immediate backtrack when other movement choices exist. After 48 decisions without progress, the agent pauses or attempts its configured fallback once for that objective. Exploration fallback tries new locations before retrying; return fallback ends at the depot with a visible review-needed state. A failed fallback eventually pauses. Rest progress and successful gather/deposit reset the stall count.

The observer displays the current objective, policy update count, and factual working/exploring/stuck/complete state. This is state-derived explanation, not a fabricated thought process. Agents can still fail; removing the infinite loop does not guarantee task success.

## Persistence, migration, and admin runs

Instructions, active/pending revisions, goal memory, Q values, review audit, and practice batches are persisted in Neon `runs.state` under existing owner/revision compare-and-swap. Additive catalog migration from `spark-properties-v1` to `spark-properties-v2` initializes comprehension to zero in allocations and receipts, preserving committed investments, points, research, and unlocks. Existing property worlds receive an empty instruction policy and pause for a briefing. Original neural checkpoints remain archived. Unknown catalogs are rejected.

Rules are `spark-grid-v3`, instructions `spark-briefing-v1`. Normal worlds stop on briefing completion/stall. Admin simulation runs continue to the selected horizon, with completed/stuck agents waiting, so reports must distinguish active work from idle decisions. Copies include the source briefing, policy, and progression; goal progress starts fresh in the copied world. Pending changes must activate before copying. Fixed-policy build comparisons retain matched instructions and memory. Neither accelerated time nor world AI trains agent policies.

## Verification and limits

Automated regressions cover blank initialization, Unicode/capacity limits, maturity without loop farming, loop detection, learned collection improvement, paused review/activation, unsupported interpretation, provider failure, ownership, tampered learning, saved-batch retries, stale adoption, isolated rewards, catalog migration, and comprehension respec compatibility.

The collection regression trains from 24 × 256 server turns and evaluates 20 separate seeds for up to 120 turns each, with both blank and candidate using the same scaffolding. The observed run delivered 60 resources and succeeded in 20/20 worlds after 6,109 updates; the blank policy delivered 2 resources and succeeded in 0/20. This is a reproducible narrow regression, **not** the formal learning gate: maps share a simple generator with a nearby initial resource. Broader geometries, instruction families, baseline variance, device responsiveness/thermal behavior, and playtesting remain unmeasured. Existing six-hour 100-agent speed targets remain unproven.

## Preview release evidence

[Preview workflow #10](https://github.com/jenschristianschroder/First-Spark/actions/runs/46870681214) passed all 43 tests, TypeScript, production bundling, and deployment for `765a3aef8230f252c614699691cd9f3bb564b238`. Deployment `dpl_8hCCNuNjiUfTnSYFkt3mExCihTcv` is READY at the [stable preview](https://first-spark-preview-jcschrod.vercel.app/). Follow-up checks returned database health `ready`, HTTP 401 for unsigned gameplay, and JavaScript responses for both the briefing Worker and goal-policy module. The earlier preview exposed a missing public asset allowlist entry; this revision corrects it.

The full local API check ran 24 persisted batches, accepted 6,096 learning updates, adopted the result without live rewards, and completed a three-resource delivery at turn 12 without recovery. This supplements the separate 20-seed engine regression above. Browser inspection reached the protected game's email sign-in screen. An authenticated browser playthrough and live free-text OpenAI interpretation check remain outstanding; provider behavior is covered by fixtures.

[Production workflow #11](https://github.com/jenschristianschroder/First-Spark/actions/runs/46871308971) was requested for the same runtime revision with database migrations disabled. The owner's configured GitHub approval is required. Production release of this revision is not yet confirmed by this record.
