# UI and graphics design specification

Status: proposed design specification, 2026-12-02. This document replaces the earlier UI direction. It defines a baseline for mockups and technical design; a first M0 interface and renderer now exist, with coverage and unverified requirements tracked in [implementation status](implementation-status.md). Formal device and rendering performance results remain unmeasured.

## 1. Intent and scope

First Spark should feel like a quiet, responsive native app surrounding a living, understandable world. Players observe one autonomous agent, teach it, and see the consequences. Admins use the same world view to inspect and accelerate isolated server simulations.

The confirmed requirements are simple graphics, readability as complexity grows, support for agents' inventions and future features, and a native app feel. The user rejected the cartoonish concept and asked for a simpler presentation that is not constrained by the existing graphical components. The visual system must accommodate unfamiliar objects without requiring a predetermined illustration for every object type.

The proposed baseline is an abstract, top-down 2D world with neutral surfaces, crisp geometry, restrained color, and adaptive inspection. The revised concept image is exploratory visual guidance; it does not define game mechanics, a complete screen, or a permanent component catalog. Palette, dimensions, navigation details, and client performance thresholds below remain proposed defaults.

| Scope | Design obligation |
| --- | --- |
| M0: learning proof | Server practice and evaluation views, an explicitly untrained agent, demonstrations, on-device training, comparison, and authorized server-run controls |
| M1: shared loop | Live world, deployment, resources and upgrade, retained activity, replay-to-teaching, and isolated snapshot tests |
| M2: V1 pilot | AI parameter editing, development history, run comparisons, and 100-agent benchmark inspection |
| Future construction and invention | Establish an extensible display contract now; introduce real gameplay only in the later prototype stages |

All world simulation runs on the server. The browser presents confirmed state, sends commands, and trains model weights on the device. Native feel does not change the preferred mobile-web/PWA delivery. See the [V1 behavior specification](v1-specification.md) for gameplay and the [architecture](architecture.md) for execution responsibilities.

## 2. Information architecture and layout

Use three stable, labeled player destinations. Each preserves its camera, selection, scroll position, and unfinished work when the player switches away. Train, Evaluate, and Use in world are actions inside screens.

| Destination | Primary content | Main actions |
| --- | --- | --- |
| World | Spatial view, agent status, object inspector, recent events | Find agent, inspect, review an event, enter practice from a permitted replay |
| Teach | Practice scenario, demonstrations, saved examples, training and comparison | Demonstrate, train on device, evaluate, select a candidate |
| Agent | Identity, active model, resources, capabilities, measured results, version history | Review a version, choose the available upgrade, open account/settings |

Admin is a separate, role-authorized workspace reached from the account menu, with a persistent Return to game action. Its destinations are Runs, World settings, and History. It shares world rendering and inspection components with player views. Every privileged operation is authorized on the server; visibility of an Admin entry is not the security boundary.

### Responsive composition

Breakpoints use available CSS viewport width and are starting values to validate with content and text scaling.

| Width | Navigation and world | Inspection and tasks |
| --- | --- | --- |
| Compact: below 600 px | Bottom tabs, compact top bar, world fills the remaining area | Nonmodal bottom inspector with summary and expanded positions; focused forms open a sheet |
| Medium: 600–1,023 px | Labeled navigation rail, world remains primary | Inspector overlays the edge or bottom; collapse it if the remaining map is under 360 px wide |
| Expanded: 1,024 px and above | Navigation rail and persistent world area | Inspector in a 320–400 px side panel; wide admin layouts may add configuration beside results |

Keep at least 360 px of world width before adding another persistent panel. On narrow screens, show one admin panel at a time with an explicit World/Settings/Results switch. Do not shrink every desktop column onto a phone.

Respect safe areas, browser viewport changes, portrait and landscape, and the on-screen keyboard. At 200% text size, switch to a simpler single-column composition where needed. Ordinary UI must reflow at 320 CSS px; the spatial map can pan within its own viewport. Sticky actions must not cover the focused field.

Browser Back closes the current route/detail or returns to its parent without losing a lesson. Nonmodal inspectors leave the map interactive. Modal forms contain focus and restore it to the initiating control on dismissal. Do not stack modal sheets as a navigation system. Preserve a form draft when possible; ask about leaving only when unsaved work would actually be lost.

## 3. Player screens and flows

### World

The top bar shows the world or scenario name and an explicit mode: Live world, Practice, Replay, or Admin test. The mode remains visible when an inspector opens. Show connection freshness separately from whether the underlying run is active or paused.

Keep the canvas dominant. Place Find agent, zoom controls, and a layer menu at a consistent edge. The proposed M0 Find agent action centers the camera; automatic follow can be added in M1 and releases when the player pans. The compact own-agent summary shows energy, cargo, and recorded activity when available. Other agents show only public information.

Recent events form a short, expandable list. Selecting an event opens its recorded moment with a visible Replay label, source time, and Return to live action where relevant. An old camera view or event selection must never silently become current live state. M0's World destination opens the server practice view; live viewing arrives in M1.

### Object inspector

Use one adaptive inspector for agents, terrain, resources, future assemblies, and unknown entity kinds. The header contains identity, type label if known, current status, and a locate action. An own-agent view may show energy, inventory, observed inputs, legal actions, and its last recorded decision. A future assembly can expose parts, connections, measured properties, and history.

Organize additional fields as typed properties with units, groups, and disclosure controls. Feature modules can add trusted inspection sections without rebuilding the app shell. Show authorized actions only when their semantics are supported by this client; explain unavailable actions when useful. A label such as Working requires actual simulation evidence. Unknown or unmeasured state is explicit.

Selection highlights both the object in the world and its row in the accessible object list. Selecting a part preserves a breadcrumb back to its assembly. Missing, removed, or expired objects retain an explanatory inspector instead of unexpectedly selecting something else.

### Teach

The opening state says Untrained and 0 examples, with a Start a lesson action. Give action explanations and task instructions without supplying hidden demonstrations or a task-solving policy.

| Step | Visible experience | Completion evidence |
| --- | --- | --- |
| Choose practice | Scenario goal and isolated Practice label | Server-created scenario is ready |
| Demonstrate | Current permitted observation, legal action controls, last action result | Server accepts the action and returns an observation/action example |
| Review examples | Saved count and inspect/remove controls | Examples are saved; pending saves remain distinguishable |
| Train on this device | Progress if measurable, elapsed time, stop/resume control | A valid candidate checkpoint is saved locally |
| Evaluate | Upload, validation, queued/running/result states | Server-produced outcomes identify the exact candidate and scenario set |
| Compare and use | Candidate versus its untrained baseline and prior version | M0 selects a practice candidate; M1 activates the chosen live version at a server boundary |

In practice, directional buttons and Gather, Deposit, Rest, and Wait reflect the V1 action vocabulary. An illegal action is unavailable with a reason; the UI must not replace a poor legal action with a strategic suggestion. There are no direct movement controls for the live agent.

Present measured outcomes with denominators and context, for example Delivery success: 8/10 practice trials. This is sample copy, not a result. Show energy loss or recoveries when relevant. Avoid a fictional intelligence meter, invented thoughts, or an unexplained confidence score. Formal held-out acceptance scenarios remain separate from player-visible practice and correction.

Use in world shows the candidate comparison and compatibility, then reports Pending activation until the server confirms the effective turn. Compatibility is required; V1 does not impose a minimum evaluation score. Switching model versions changes future decisions and preserves world progression. Local training interruptions resume from saved examples/checkpoints; offline training can use saved examples, while new practice and evaluation require a connection.

Replay corrections create a separate server practice scenario. Keep the original event intact and label alternative outcomes as practice. A retained replay or baseline that has expired must be identified as unavailable.

### Agent

Prioritize identity, deployment state, current capabilities, resources, and measured task results. Version history distinguishes local draft, uploaded candidate, evaluated candidate, pending activation, active, and previous versions. Keep one active deployment visible throughout replacement.

The M1 upgrade screen shows the available cargo upgrade, cost, current capacity, resulting capacity, and server-confirmed purchase state. A broader research tree, additional currencies, and social galleries arrive only with their gameplay. Do not populate the initial UI with decorative feature placeholders.

## 4. Admin workspace

### Run setup and observation

Use a persistent run header containing run identity, Admin test, status, simulated time, AI mode, intervention mode, requested pace, and achieved pace. Provide access to source scenario/snapshot, configuration version, model cohort, seed, horizon, budget, and stop reason. Collapse secondary metadata behind Details on a phone.

| Control or panel | Required behavior |
| --- | --- |
| New run | Choose a server scenario or permitted snapshot, cohort, configuration, seed, AI/intervention modes, stopping horizon, and budget |
| Pace | Request a server-permitted multiplier or maximum available pace; show achieved throughput independently |
| Start, pause, resume, stop | Send commands to the selected isolated server run; show pending state until acknowledged |
| Advance one turn | Available for a server-confirmed paused test; display the resulting committed turn |
| Run again | Create a new run from the recorded starting state; retain the earlier run and report |
| World and inspector | Observe sampled committed states; inspect permitted agent, object, event, and configuration data |
| Results and comparison | Identify both runs, changed parameters, modes, completion status, logical horizons, outcomes, runtime, and measured or estimated cost |

The confirmed benchmark targets are 100x fixed-input and 10x fresh world AI for 100 agents. Label these as targets until measured. Requested 100x is not proof of achieved 100x. Report achieved speed from committed simulated duration divided by elapsed execution time using the [acceptance protocol](acceptance-matrix.md); any recent-rate estimate is separately labeled. Pauses, waiting for AI, and incomplete runs remain visible in reports.

Fixed scenario with AI disabled, recorded AI proposals, and fresh AI generation have distinct labels. Keep player intervention mode separate: fixed policies, recorded deployments/purchases, or manual admin intervention. Acceleration does not train models or invent player choices. Changing a run's modes or intervening manually must be recorded and makes the result ineligible for a matched automated benchmark where applicable.

At high speed, update the viewer from sampled server states and retained events. Do not replay every accelerated turn as an animation backlog. Closing the viewer does not stop an automated server run. Pausing an isolated test takes effect at its committed boundary; pausing replay playback affects only viewing. Live multiplayer acceleration is deferred.

### World settings

Separate the selected live world from test configurations with an explicit scope label and named destination. Render the [V1 parameter catalog](v1-specification.md) as validated fields with units, allowed ranges, current value, proposed value, and an explanation of the effect. Identify AI guidance versus enforced limits. Unsupported future settings must not appear operational.

Keep edits as a draft until Apply changes. Show a compact difference review, destination, and activation behavior; the final action names the affected world or run. Report Pending and then the server-confirmed configuration version and effective turn. Validation errors preserve the draft and identify the affected fields. A concurrent change requires a refreshed comparison before applying, never a silent overwrite.

Restoring settings creates a new configuration version affecting future turns. Testing settings creates an isolated run; applying selected settings to live does not import test rewards, inventories, or discoveries. Fresh-AI failures, budgets, or throughput constraints show a concrete reason and available next actions without silently changing AI mode.

## 5. Graphics system

### Visual language

Use flat, economical geometry with precise edges and generous empty space. The world should remain legible as a spatial environment: object position, extent, orientation, and relationships matter. Avoid character faces, toy-like proportions, pictorial building sprites, ornamental terrain, glossy materials, and decorative particle effects as the baseline style.

| Element | Proposed representation | Meaning to preserve |
| --- | --- | --- |
| Terrain and regions | Quiet planar fills and boundaries; grid only where it explains the rules | Traversable area, region extent, and relevant cell boundaries |
| Agents | Compact neutral marker; direction notch only when facing is recorded; own agent has a persistent distinct outline | Position, recorded facing where available, ownership, selection |
| Resources and hazards | Simple geometry plus a symbol, pattern, or label | Availability or risk without relying on color alone |
| Objects and assemblies | Geometry derived from recorded bounds and parts; outline and sparse internal detail | Actual footprint, structure, orientation, and state |
| Connections and fields | Lines, endpoints, or area overlays drawn only when supported by data | Relationship type, actual joints, direction, or affected area |
| Selection and focus | Accent outline plus label; keyboard focus has a distinct outer indicator | Selected object versus currently focused control |

These are visual conventions, not an inventory of allowed inventions. A new object need not resemble a wheel, tank, machine, or any previously illustrated item. An agent's marker also does not imply a humanoid body or a physics capability.

Keep world geometry at world coordinates. A separate labeled schematic may rearrange a connection graph for inspection, but must not be mistaken for spatial position. Crossing lines are not joints unless a joint is recorded. Do not animate flow, rotation, growth, or activity without corresponding supported state. If only start/end positions are known, do not invent a traversed route.

### Extensible presentation contract

Separate domain entities and simulation behavior from declarative visual descriptions. A new entity kind expressed through supported geometry and properties must display without a bespoke sprite, an asset pack, or a new type-specific client branch. Graphics describe supported state; they do not define what the simulator is allowed to invent.

The minimum conceptual contract is below. Exact serialization, schema names, numeric limits, and transport belong in technical design.

| Contract group | Required information and behavior |
| --- | --- |
| Identity and compatibility | Stable entity ID, visual schema version, entity/state revision, world/run and logical time |
| Placement and bounds | World position, orientation, extent, hierarchy where relevant, and a fallback footprint |
| Visual geometry | Bounded layers of points, lines, paths, polygons, and simple shapes, with semantic style roles; composition is not tied to gameplay type names |
| Relationships | Typed links, endpoints/ports when present, direction, and actual connection identity; fields and regions use area geometry |
| Inspection | Authorized label, plain-text description, typed properties, units, known/unknown state, and grouping hints |
| Interaction | Selectable identity, supported capability/action references, visibility scope, and availability reasons |
| Fallback | Readable identity, generic footprint or marker, and an honest summary when optional visuals are unsupported |

Use trusted, versioned view adapters only when a new kind of presentation needs more than the generic contract. This extension route must support future layers, overlays, inspector sections, and actions while preserving stable navigation. A new graphical primitive may require a client update; a new physical behavior also requires engine support. Neither is silently enabled by an AI-written description.

Unknown entity kinds using known geometry render normally. Unknown optional fields are ignored safely. Unknown geometry or a newer incompatible schema falls back to the supported envelope and property summary, with an update/detail-unavailable message where needed. If reliable position is absent, show the entity in the object list rather than inventing its location. Unsupported actions do not become executable controls.

Validate geometry, coordinates, nesting, text length, and complexity against explicit limits before rendering. Treat labels as text and descriptors as data; do not execute supplied scripts, HTML, shaders, or arbitrary SVG content. Derive and filter presentation data through authorized server views. Hidden properties must not leak through labels, search results, silhouettes, connections, or cached inspections. On sign-out or a permission change, clear inaccessible detail.

### Detail and density

| View | What is visible | What opens on demand |
| --- | --- | --- |
| Region overview | Terrain, simplified footprints, agent markers or count clusters, selected object | Names and aggregate activity |
| Nearby world | Object silhouettes, relevant parts, important state changes | Selected relationships and local labels |
| Selected object or assembly | Part hierarchy, meaningful connections, measured state | Property groups, individual components, history, schematic |

Choose detail from projected size, visible density, and device budget, not zoom alone. Keep identity and selection stable during transitions. The selected object, own agent, and inspected relationship take priority; reduce unrelated detail first. Give clustered markers a count and a way to list their members. Preserve the selected member's identity while a group is collapsed.

Cull off-screen content, reuse geometry, bound labels, and load detailed inspection on demand. Reduced-detail mode must preserve interaction and disclose unavailable detail. Do not distort footprints or hide a relevant hazard to reach a frame target. Surface an inaccessible detail limit rather than silently showing a misleading partial mechanism. Rendering fewer frames never skips server turns.

## 6. UI components and design tokens

Maintain shared components for the app shell, labeled navigation, mode/status indicators, world toolbar, adaptive inspector, property rows, event list, model comparison, form fields, run controls, and notices. Every interactive component needs default, pressed, focused, disabled-with-reason, pending, and error states as applicable. Use familiar system typography and simple consistent line icons; label unfamiliar actions.

### Proposed color roles

| Role | Light | Dark | Use |
| --- | --- | --- | --- |
| Canvas | `#F7F8FA` | `#11151A` | Quiet world/application background |
| Surface | `#FFFFFF` | `#1B222B` | Panels and controls |
| Primary text | `#20252B` | `#EEF1F5` | Essential labels and values |
| Secondary text / meaningful stroke | `#59636E` | `#AFBAC7` | Metadata, object edges, necessary control boundaries |
| Decorative divider | `#D8DEE6` | `#34404D` | Nonessential separators only |
| Accent | `#245BD8` | `#8CB4FF` | Selection, focus, primary action |
| Success | `#20734C` | `#80C7A0` | Confirmed completion, with text/symbol |
| Warning | `#8A5900` | `#E3B361` | Attention needed, with text/symbol |
| Error | `#B43838` | `#FF9F9F` | Failure, with explanation and recovery action |

Use white text on the light theme's filled accent button and dark canvas-colored text on the dark theme's filled accent button. State colors are foreground roles on the listed neutral backgrounds; do not assume arbitrary mixtures or opacity preserve contrast. Match system light/dark preference with an explicit setting. Color identifies a visual role, not an object's universal physical material.

| Token | Proposed baseline |
| --- | --- |
| Typeface | Platform system sans-serif; tabular numerals for time and run metrics |
| Type sizes / line heights | Title 20/26 px, body 16/24 px, controls 15/20 px, metadata 13/18 px; use scalable units in implementation |
| Spacing | 4, 8, 12, 16, 24, 32 px; 16 px compact page margin |
| Shape | 8 px control corners, 16 px sheet corners, restrained separators and elevation |
| Targets | At least 48 by 48 CSS px for primary touch controls; small world marks use expanded hit areas or an accessible chooser |
| Strokes | Usually 1–1.5 CSS px for world geometry, 2 px for selection; keep meaningful edges visible at every scale |
| Motion | 120–220 ms for interface transitions; reduced motion uses immediate state changes or brief fades |

The world geometry is independent of panel corner radii and icon styling. Use animation to explain a change, never as the only evidence of that change. Sound and haptics are optional future enhancements; no required information depends on them.

## 7. Interaction, state, and accessibility

### Input behavior

| Intent | Touch/pointer | Equivalent access |
| --- | --- | --- |
| Select an object | Tap/click; show a chooser when hit areas overlap | Searchable/filterable object list and keyboard selection |
| Move the view | Drag; panning does not issue agent commands | Camera controls and arrow keys while the map itself is focused |
| Zoom | Pinch or supported wheel gesture | Labeled plus/minus and fit controls; browser page zoom remains available |
| Inspect more detail | Expand inspector or select a part | Expand button, property list, part hierarchy |
| Dismiss or return | Close/Back control; sheet gesture where supported | Escape for dismissible overlays and predictable browser Back |

Do not intercept page scrolling or browser shortcuts outside the map's interaction context. Essential actions must work without hover, long press, dragging, or a multi-touch gesture. Save camera state separately for live worlds, practice runs, and replays.

### Truthful status and recovery

| State | UI requirement |
| --- | --- |
| First load / empty | Stable shell, labeled loading state; distinguish no examples or events from a failed fetch |
| Command pending | Immediate acknowledgement of input, named operation, and prevention of accidental duplicate submission; world state changes only after confirmation |
| Slow or disconnected | Keep the last confirmed view with last-update time and stale/reconnecting label; suspend controls requiring fresh state |
| Training interrupted | Preserve saved examples and last valid checkpoint; offer resume/restart with a clear saved point |
| Server run active / paused / waiting | Reflect the server status and reason; a frozen picture does not imply that the server paused |
| Rejected or failed | Explain what failed, retain valid input, and provide retry or correction; do not invent progress percentages |
| Reconnected | Fetch actual state and pending-command outcomes before retrying; do not blindly repeat purchases or deployments |
| Removed / expired / unauthorized | Explain the missing detail and return path; clear data the viewer is no longer entitled to access |

Navigation and input feedback should be immediate even when the result waits for the server. Late responses must be matched to the originating world/run, selection, revision, and command. They must not overwrite a newer inspector or switch the current context. Use simulation time for game events and wall time for update age, runtime, and operating limits, with explicit units.

### Accessibility baseline

Target WCAG 2.2 AA in implementation. Require 4.5:1 contrast for normal text and 3:1 for large text and meaningful non-text controls/graphics. Support 200% text resizing, visible unobscured focus, keyboard operation, and text alternatives. The 48 CSS px touch baseline is a project proposal, not WCAG's stated minimum.

Provide a semantic object list and property inspector alongside the spatial renderer. A screen-reader user must be able to find their agent, inspect permitted state, teach, compare results, and operate available run controls. Announce meaningful status changes without reading every simulation turn. Pair color with text or shape; honor reduced motion. Verify both themes, zoom, focus order, and VoiceOver/TalkBack on reference devices. This specification and a palette calculation alone do not establish conformance.

## 8. Performance and validation

Client frame rate and input response are separate from server simulation throughput. Proposed reference devices remain iPhone 13/Safari and Pixel 7/Chrome. Record device, OS/browser, viewport, rendering resolution, thermal conditions, and whether training is active.

| Visual fixture | Workload | Proposed client target |
| --- | --- | --- |
| R0: baseline | Existing 32-by-32 region, 100 agents, 24 resource nodes, 16 hazard cells, one depot | Aim for 60 fps during camera interaction; p95 frame interval at most 20 ms |
| R1: assembly inspection | R0 plus 10 synthetic assemblies of 20 parts and 20 connections each | Same target, including selection and inspector changes |
| R2: dense scene | R0 plus 50 synthetic assemblies of 40 parts and 40 connections each | With adaptive detail, aim for at least 30 fps; p95 frame interval at most 40 ms |

R1 and R2 are display fixtures, explicitly labeled Synthetic display test. They do not prove agent invention, imply these mechanics exist in V1, or change the server benchmark workload. Their full data contains 200/2,000 parts and 200/2,000 connections respectively; actual drawn detail depends on the view. Include branched, cyclic, overlapping, and unfamiliar shapes, not just repeated familiar machines.

After warm-up, record three 60-second pan/zoom/selection traces per fixture in both themes on each device. Report frame intervals, input-to-feedback, drawn object/label counts, memory where measurable, loading delays, and selection failures. Repeat R0 interaction while the A04 training workload is active; maintain A04's p95 input-to-feedback ceiling of 200 ms and report frame performance separately. Freeze fixture versions and numeric geometry/text/nesting limits before measurement.

The attached admin viewer follows the existing proposed progress target: refresh committed progress at least once per wall-clock second during execution, with p95 viewer delay at most two seconds. Keep that measure separate from smooth camera rendering. There are no measured graphics or server-speed results yet.

### UI acceptance checks

All checks are **not run**. UI01–UI08 form A18; UI09–UI12 form A19 in the [acceptance matrix](acceptance-matrix.md). Run applicable M0 portions first and extend coverage when M1/M2 features arrive; future gameplay is not a prerequisite for synthetic rendering checks.

| ID | Check | Acceptance evidence |
| --- | --- | --- |
| UI01 | Navigation continuity | Switching destinations and using Back restores camera, selection, saved lesson, and scroll; Admin returns to player context |
| UI02 | Adaptive layout | At 320, 390, 768, and 1,280 CSS px, portrait/landscape and 200% text, controls remain reachable and focused content is unobscured |
| UI03 | Inspection and modes | Users find their agent, inspect a permitted object, identify live/practice/replay/test, and understand what a pause control affects |
| UI04 | Teaching truth | An untrained start, server demonstrations, local training, server evaluation, comparison, and pending/confirmed activation are distinguishable; no live manual steering |
| UI05 | Admin workflow | Run and configuration controls address the selected server scope; modes, requested/achieved pace, failure reasons, and comparison provenance remain visible |
| UI06 | Recovery | Delayed, failed, duplicate, reordered, and disconnected responses preserve saved work and cannot falsely complete or misapply an action |
| UI07 | Privacy | Player and admin views expose only authorized fields, geometry, search results, and actions, including after a role/session change |
| UI08 | Accessible operation | Keyboard and screen-reader users complete the supported core flows; both themes, contrast, text scaling, gesture alternatives, and reduced motion are verified |
| UI09 | New entity kinds | Add an unfamiliar entity kind using supported descriptors; it renders and can be inspected with no dedicated artwork or type-specific client change |
| UI10 | Compatibility and limits | Unknown schema/geometry, missing data, invalid coordinates, deep nesting, and excess complexity produce bounded fallbacks; valid neighboring content remains usable |
| UI11 | Visual fidelity | Zoom and detail changes preserve identity, footprint, real joints, observed state, and selected-part context; missing motion data never produces a fictional mechanism |
| UI12 | Rendering budget | R0–R2 results meet the stated device targets or trigger an explicit baseline revision before expanding scope; record failures and actual detail levels |

Engineering owns implementation evidence; the playtest lead owns comprehension observations; the product owner reviews visual direction and changes to targets. UI03/UI04 should be observed during A06's existing five-person teaching pilot, rather than treated as claims from internal review alone.

## 9. Design handoff and remaining choices

The next design artifacts are a compact World view with agent and unfamiliar-object inspectors, the Teach sequence including its empty/error states, an Agent/version comparison view, and an expanded admin run/settings/comparison view. Include light/dark states, selection at three detail levels, and the same object on phone and desktop.

Technical design should specify the versioned visual envelope and privacy filters, trusted adapter registration, numeric complexity budgets, hit testing and semantic object access, state/update reconciliation, and renderer choice. Evaluate Canvas, SVG, WebGL, or a combination against R0–R2 and accessibility; this document does not select a library. Keep model-training work from blocking interaction.

Product review can refine palette, perspective, navigation, and interaction sizing against this baseline. Construction semantics, new physical rules, discovery credit, and a broader research UI remain tied to their later gameplay stages. Technical design can proceed now with these documented assumptions; no further product decision is required merely to begin it.

## References

Reviewed 2026-12-02. Apple guidance informs familiar navigation and task presentation; the implementation remains web-based. WCAG supplies the accessibility baseline. The project-specific layouts, targets, and rendering contract are design proposals.

- [Apple Human Interface Guidelines: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- [Apple Human Interface Guidelines: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- [W3C: Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)
