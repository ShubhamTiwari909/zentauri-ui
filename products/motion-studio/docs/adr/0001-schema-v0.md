# ADR 0001: Schema v0 and its rules

- **Status:** Accepted (Phase 0)
- **Date:** 2026-12-07
- **Code:** `packages/core/src/schema.ts`, `packages/core/src/properties.ts`, `packages/core/src/migrate.ts`

## Context

Motion Studio stores animations in its own engine-independent schema. GSAP, Motion and the exporters are adapters around it. If the schema's meaning is loose, each adapter will interpret it differently and the exported code will not match the preview. These rules are fixed before any adapter is written, and Zod enforces them.

## Decisions

| Topic                  | Rule                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Time                   | Integer milliseconds from the start of the timeline (`t`).                                                                                                                            |
| Source of truth        | Keyframes on tracks only. There is no animation-level duration or ease. A timeline's length is its last keyframe.                                                                     |
| Easing                 | The `ease` on a keyframe applies to the segment that **starts** at it. The last keyframe's ease is ignored. This matches CSS keyframes and Motion's `ease[]`; GSAP maps it per tween. |
| Ease values            | A preset (`linear`, `easeIn`, `easeOut`, `easeInOut`) or cubic-bezier points `[x1, y1, x2, y2]` with x in 0–1. Default is `linear`.                                                   |
| Properties             | Closed list: `opacity`, `x`, `y`, `scale`, `rotate`, `backgroundColor`.                                                                                                               |
| Units                  | Fixed per property in v0: `x`/`y` px, `rotate` deg, `opacity`/`scale` unitless. Tracks carry no unit field.                                                                           |
| Ranges                 | `opacity` 0–1, `scale` ≥ 0.                                                                                                                                                           |
| Transform order        | translate (`x`, `y`) → `rotate` → `scale`, always, whatever order tracks appear in.                                                                                                   |
| Colour                 | Hex only (`#rgb`, `#rrggbb`, `#rrggbbaa`), interpolated in sRGB.                                                                                                                      |
| One track per property | An element has at most one track per property in a timeline.                                                                                                                          |
| Targets                | Tracks point at element ids. Ids are lowercase kebab-case. Exporters map ids to React refs or `data-ms-id` attributes.                                                                |
| Triggers               | `load` only in v0. Hover, click and scroll arrive in v0.3.                                                                                                                            |
| Springs                | Not in v0. Planned for v0.3 as a keyframe ease, `{ "type": "spring", ... }`, simulated and baked for scrubbing.                                                                       |
| Unknown keys           | Rejected, not dropped, so a typo never disappears silently.                                                                                                                           |
| Engine extras          | Namespaced under `extensions` (for example `extensions.gsap`). Adapters ignore namespaces that aren't theirs.                                                                         |
| Versioning             | Integer `schemaVersion`. Every bump ships one migration function in `MIGRATIONS`. Files from a newer version are refused with a clear message.                                        |

## Consequences

- Adding a property, unit or trigger is a schema change: it needs a parity test, and a version bump if old files would read differently.
- The plan's earlier example, with both per-track keyframes and an animation-level `transition`, is not valid v0. `loadProject` rejects it.
- Units per track (for example `%` or `rem`) are deferred. Fixed units keep parity tests exact for the MVP.

## Open questions

- Colour interpolation space: sRGB is proposed. Confirm once both engines are measured.
- Minimum browser support for the editor and for exported code.
