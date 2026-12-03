# Continuing progression and a persistent world

The next milestone adds [survival, security and prosperity](survival-and-prosperity.md) in a separately versioned needs-based bot mode. Purposeful material use and bounded reserves replace endless collection there; existing persistent reference trials retain their previous rules.

Direction confirmed and first slice implemented on 2026-12-03. First Spark is intended to support the same agent and world for years. A short experiment measures a window of that life; its finish line is not an endgame or a reset of the player's identity. The owner remains the only human tester, with reference bots supplying other participants.

## Design contract

Keep identity, earned entitlements, learned behavior, discoveries and meaningful history across play sessions and balance updates. Preserve the original requirement that a new player agent starts untrained. Properties change capabilities; a briefing expresses intent; a learned policy chooses supported actions. A stronger build must not secretly receive an expert controller.

Progress should continue through useful participation, with choices at several timescales:

| Timescale | Intended decisions | Current evidence |
| --- | --- | --- |
| Minutes | Allocate, brief, observe, understand failure and recover | Supported by the property/briefing prototype |
| Days | Specialize, compare equipment, adapt to resource conditions, contribute to projects | Persistent reference-bot experiments exercise a limited version |
| Weeks | Pursue longer research and construction goals, improve designs, discover different environments | Not yet implemented as a complete loop |
| Months and years | Develop a distinctive agent, create and maintain inventions, explore new combinations and opportunities | Product direction; retention and invention remain unvalidated |

Do not stretch a finite tutorial by inflating all numerical prices. Long-term depth needs additional *useful choices*: properties with actual effects, materials with different constraints, component-based inventions, environmental variation and competing demands. New content should make more builds viable. Avoid requiring everyone eventually to own every property or making earlier investments obsolete at each release.

The allocation budget remains zero sum at any instant: assigned plus unspent points equals all earned points. Additional points increase that budget over time. Research pays to move committed points. The player controls their real agent's build and must see the exact cost before accepting a respec. An experiment may explicitly simulate those decisions for reference bots; it cannot spend the owner's live balances or decide Spark's build.

No forced prestige reset, identity wipe, expiry of earned points, or login streak is introduced. A world may consume materials for upkeep and equipment may wear out, but resource scarcity must have a recoverable path and an intelligible explanation. Long-term play should remain viable after absence, rather than depending on constant monitoring.

## First implemented progression model

`game/lifetime-progression.ts` defines `spark-lifetime-v1`, used by grid v5 player worlds and persistent lab v2. Numbers are provisional test parameters, not final years-long balance. The base property catalog stays v2; its original effects up to ten points remain unchanged. Historical lab v1 uses its original rewards and controller.

- The seven introductory milestones pay once. Their activity conditions now count **useful work actions**: first visits to cells, successful resource gathering, credited deliveries, and completed processing/crafting/construction contributions. Wait, rest, failed actions and repeated travel through known cells do not count.
- Every 100 useful actions grants five research. Successful gathering counts as work; mastery contribution is credited on delivery, new-cell exploration and successful production/construction. Re-depositing withdrawn building supplies gives no delivery credit.
- Cumulative contribution required for mastery stage `n` is `ceil(250 × n^1.5)` for `n >= 1`. Each stage grants one attribute point and two research. The threshold grows but no final stage is defined.
- Every five mastery stages increases carrying-strength and energy-reserve investment limits by five. Other property limits stay unchanged. For invested points `p > 10`, effective investment is `10 + 5 × log2(1 + (p - 10)/10)`. Capacity is `3 + floor(effective investment)`; maximum energy is `100 + round(10 × effective investment)`. This is a deliberately small extensible start, not a complete multi-year property catalog.
- The safety net is a **balance floor**, not recurring income: every 300 eligible deployed turns, an agent with less than three research receives only enough to reach three. One-point respec costs three. No attribute points are paid for waiting, research does not accumulate above the floor, and no briefing/finished/stuck agents receive the allowance. Reference bots are eligible active participants. Practice worlds cannot export rewards or receive this allowance.
- Existing earned rewards, unlocks, visited cells and allocations are preserved. New useful-work and mastery counters start at zero on first activity; old gains are not retroactively removed or re-granted. Existing introductory milestone identities are retained.

The current world is spatially bounded, so first-visit rewards are finite. Continuing delivery and useful economic work supply repeatable contribution. This protects against stationary Wait rewards, but it is not a proof against all future economy exploits. Every new mechanic needs verified contribution rules and duplicate-credit checks.

## State retention and transaction rules

Recent grants and build receipts are bounded to 256 entries. Compaction retains cumulative archived point/research totals; fixed milestone IDs and monotonic work/mastery/allowance counters prevent rewards from paying again. This changes storage size, not entitlements. The Progress screen distinguishes the recent history from older rewards included in the totals. Build revisions remain monotonic; an expired receipt retry with its original world revision is rejected as stale rather than charged again.

The existing server quote, entitlement checks, cargo compatibility, exact research deduction and next-turn activation remain mandatory. Allocation cannot refill energy or erase a recovery. Automatic bot reviews use those same transaction functions, with the same cost and limits. A checkpoint includes counters, active/pending allocations, research spent and recent receipts.

Events retain the latest 500 entries, samples about 25 per trial, resource slots stay bounded, and bot load-history windows keep at most eight entries. Long-term aggregate metrics survive these bounded histories. Full archival queries, backup/restore drills, deletion policies, world migrations and year-scale database cost controls remain future infrastructure work.

## Sustainable opportunities and material accounting

In persistent bot worlds, fiber replenishes; individual ore deposits remain finite and visibly depleted. At a configurable prospecting interval (default 1,800 turns), the server replaces one exhausted ore slot with a new 20-unit deposit. Seeded placement, a new deposit ID/generation and a discovery turn make it a new opportunity rather than a silent refill. If no ore is exhausted, the check creates nothing. This occurs independently of OpenAI; fresh world AI stays off in reproducible bot experiments.

The source ledger separately records discovered ore. Conservation includes initial stock, regeneration, discoveries and production, balanced against remaining deposits, carried cargo, depot/project stock, consumption and losses. Contended actions revalidate shared supplies. A fixed map and renewal rate intentionally expose population pressure; adding bots does not automatically create more resources.

Frames are a capacity investment, not a compulsory milestone. A persistent reference bot considers a frame only after two full deliveries within 600 turns and sufficient estimated per-agent work for the next 600 turns: at least `max(16, 2 × capacity)` resource units. Estimates use current stock and fiber renewal, and omit uncertain future ore discovery. It reserves construction alloy and at least two fiber when crafting; processing keeps one upkeep fiber after station completion. Concurrent processing rechecks outstanding project/frame demand. Reports expose actual gathers while a frame was equipped and currently unused frames. These are usage indicators, not a causal estimate of payback; matched frames-on/off runs remain necessary.

Reference bots retain a return-cargo intent until deposition or cargo loss, so crossing a replenished node cannot reverse the trip. A year-scale soak exposed this late-session loop after roughly 22,000 turns; the soak now asserts continued deliveries as well as ledger integrity.

This renewal cycle prevents permanent ore exhaustion in the test world. It does not solve the whole long-term economy: accumulated stock, expanding capacity, energy efficiency, recurring sinks, project variety, geographic access and specializations still require balance experiments. A fixed station recipe is construction, not an invention.

## Recoverable agent failure

Spark retains its chosen resource target until it is depleted; a partial load can return to the depot. With the player's `whenBlocked: explore` instruction, an unsuccessful fallback waits for 30, 60, 120, 240, then at most 300 turns before reassessing. Temporarily blocked resource targets are remembered. Waiting for empty deposits can end early when usable stock appears. Successful gathering or delivery resets the backoff.

This resets goal scaffolding, not learned action values. It does not supply a route, gather skill or construction actions. Explicit pause/return fallback semantics remain deliberate stops; practice failures remain terminal learning samples. A previously paused recoverable explore-stall can resume with Start without discarding the accepted policy. Untrained or poorly trained agents may still perform poorly, and that remains visible in the report.

## Experiments for the long term

Keep two experiment families. Historical baseline trials use fixed builds and original lab v1 mechanics so their results remain interpretable. Persistent lab v2 supports fixed, invest-only or adaptive reference builds, renewable ore opportunities and continuing progression. The source Spark allocation, policy and live world remain unchanged.

Bots review at most once every 300 turns and only when empty at the depot, not recovering and with no pending build. Investment follows the profile's supported priorities. Adaptive reviews may move one point from carrying when fewer than a quarter of deliveries have been full, or from hazard tolerance when there is no hazard benefit, into available efficiency/reserve/recovery. They pay three research for that one-point move. This is transparent test behavior, not an optimal player model; report the count, spend and latest reason.

Ordinary player and OpenAI admin sessions also use rolling stopping horizons: up to 21,600 turns beyond the current turn, rather than a six-hour lifetime ceiling. They retain the explicit four-minute server-session budget and require resume; continuous unattended live-world scheduling is still future work.

Exact trials can cover 100 through 31,536,000 one-second turns (365 days), subject to 50 million agent-turns per series. A one-agent year with one seed/profile fits; a 100-agent year does not. The legacy ceiling remains 21,600 turns and 20 million agent-turns. Unlimited requested pace removes deliberate sleeps, not CPU, database or budget limits. The runner still checkpoints at most 1,000 turns per batch and rotates Workflow segments. A paused series can receive an explicit additional ten minutes of server time, up to 24 cumulative hours; this does not alter its frozen mechanics or source snapshot.

Use matched seeds and an experiment matrix: 1/10/100 agents; fixed/invest/adaptive; frames on/off; scarce/balanced/hazardous worlds; Spark absent/present; then day/week/month/year horizons within the work limit. Track ongoing useful work, marginal benefit of points, specialization diversity, idle/scarcity time, renewed/consumed/stockpiled materials, equipment usage, actual respecs, affordable recovery and checkpoint growth. Separate starting research from newly earned research and gross grants from spending. Export status must make partial reports unmistakable.

Long simulated time demonstrates mechanics stability only. It does not establish years of human engagement, novelty, production uptime or hosted cost. Follow with owner play sessions and a component-based invention slice before claiming a sustainable long-term game.
