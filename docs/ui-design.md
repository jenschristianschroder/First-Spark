# UI and graphics direction

Status: design direction, 2026-12-02. The user requires simple graphics that remain useful as world complexity grows, support agents' inventions, and an interface that feels like a native app. The layouts and visual system below are proposals. No UI, renderer, or invention system has been implemented or benchmarked.

## World graphics

Start with a flat, top-down 2D presentation using crisp geometric shapes, a restrained palette, and a consistent visual vocabulary. This is a proposed perspective, not a confirmed art-style choice. The setting and precise palette remain open. Geometry should remain sharp at different zoom levels and display densities; the rendering library is a technical-design decision.

Agents have a clear silhouette and direction marker. Distinguish the player's agent with an outline and selection treatment. Terrain stays visually quiet; resources, hazards, structures, and interactive parts have recognizable shapes. Use labels selectively, and pair color with shape, pattern, or icons where it carries meaning.

## Inventions rendered from their parts

Render each assembly from the components, connections, positions, orientation, material properties, and observable states recorded by the server. Provide reusable visual primitives for supported components rather than requiring a separately authored illustration for every complete invention. A new combination of supported parts can then appear immediately through the same rendering path.

For example, a future device could be represented by a container shape, connecting lines, and a moving actuator marker. Fill level, connection state, and movement reflect actual simulated values. This is an illustration of the visual approach, not a commitment to implement fluid or actuator mechanics in V1.

The renderer must preserve meaningful structure: connected parts remain visibly connected, orientation is understandable, and inspection can identify the selected component within its assembly. Decorative animation must not suggest energy, flow, movement, or a functioning mechanism that the simulation has not recorded. Unsupported component data gets a clear fallback representation; an AI-written name or description does not establish a working invention.

| View | Proposed detail |
| --- | --- |
| Region overview | Terrain, agent activity, and assembly footprints or simplified silhouettes; labels for selected or important objects |
| Nearby world | Components and important connections, with small state indicators |
| Selected invention | Component identities, connections, supported flow/state overlays, and an inspector for the chosen part |

Keep selection and object identity stable across these views. Show connections and detailed overlays on demand. Use viewport filtering, reusable geometry, and reduced visual detail to control rendering work; evaluate the implementation on the target phones. Skipping presentation frames must never skip server simulation turns.

Invention gameplay remains a later prototype stage. M0 should establish the primitive-based rendering contract and exercise it with clearly labeled synthetic assemblies. Those fixtures test display and inspection only; they are not evidence that agents invented or operated the objects.

## App interface

The preferred delivery remains a mobile web app. Native feel describes the interaction quality and layout; it does not select native binaries or promise operating-system features that have not been tested.

Use a stable app shell, familiar typography and iconography, clear touch targets, consistent spacing, and restrained transitions. Preserve the selected world location, object, and relevant scroll position when switching sections. Respect display safe areas, orientation changes, text scaling, and expected back/dismiss behavior on supported devices.

| Player section | Purpose and proposed controls |
| --- | --- |
| World | Map fills most of the view; compact agent status, recent activity, focus-agent control, and tap-to-inspect objects |
| Teach | A persistent teaching workspace: choose a server practice scenario, demonstrate actions, train on the device, compare server evaluation results, and choose a model for the live world |
| Agent | Identity, resources, capability choices, measured task results, and model-version history |

On phones, use three labeled bottom tabs for navigation. Actions such as Train, Run test, or Use in world belong inside their relevant screen. A small inspection panel can expand from the bottom while retaining the world's context. On wider screens, the same inspection content can appear in a side panel. Use a modal sheet for a focused task or form, with clear completion and dismissal controls; do not make nested modal sheets the main navigation structure.

The first-session UI makes the untrained state explicit and offers a small demonstration task. Progress feedback reports measured behavior, such as completed delivery trials, rather than inventing knowledge or inner thoughts. Preserve teaching examples and make interrupted training resumable.

## Admin workspace

Provide a dedicated admin workspace with the same world graphics and object inspector. On larger displays, keep configuration beside the world view and run metrics/events within easy reach; collapse these panels on phones.

Keep selected world/run, simulation mode, simulated time, requested/achieved speed, and run status visible. Run, pause, single-step, reset, and comparison actions operate on the selected server test run. Parameter forms show units, valid ranges, current values, and pending changes. An invention can be inspected with the same visual vocabulary used by players, with additional authorized diagnostics when available.

## Interaction, accessibility, and server state

Show Live world, Practice, Replay, or Admin test clearly. Label pause controls by what they pause. A player pausing replay playback does not pause the live world; an authorized admin can pause a selected test run at its server boundary.

Give immediate feedback that an input was received, then reflect its confirmed result. A pending action or reconnecting state must be distinguishable from a completed world action. Browser animation and navigation remain responsive while server runs continue independently. Report meaningful update delay without placing worker or infrastructure terminology in ordinary player flows.

Support tapping and dragging to inspect/pan, with pinch zoom plus explicit zoom/focus controls. Essential actions must be available without a special gesture or hover. Proposed touch-target baseline: at least 48 CSS pixels for primary controls. Provide keyboard focus, readable text descriptions for selected world objects, sufficient contrast, and reduced-motion behavior. Color or animation alone must not carry essential state.

## First design validation

The first mockup should show the World screen, an agent inspector, and a synthetic invention opened from its footprint down to a component. Include the phone and wider-screen forms of the same view. Validate that people can find their agent, understand an assembly's connections, enter teaching, and distinguish a live world from a test.

Stress the renderer with the existing 100-agent workload and progressively more components/connections. Record client frame times, input response, memory, and selection accuracy separately from server simulation throughput. Define a visible-component budget and camera-animation target during technical design; no rendering performance has yet been demonstrated.

Before implementation, review the top-down proposal, visual vocabulary, navigation, and inspector behavior with the product owner. The native feel and support for growing invention complexity are established requirements; detailed layouts and renderer technology remain design choices.

## Design references

Reviewed 2026-12-02 as interaction guidance; these references do not imply that native Apple UI components are available directly in the web implementation.

- [Apple Human Interface Guidelines: Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [Apple Human Interface Guidelines: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- [Apple Human Interface Guidelines: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
