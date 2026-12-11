# ADR 0005: Timeline depth, markers and schema v2

- **Status:** Accepted (Phase 4, v0.2)
- **Date:** 2026-12-08
- **Code:** `packages/core/src/schema.ts`, `packages/core/src/migrate.ts`, `apps/editor/src/components/Timeline.tsx`, `apps/editor/src/components/CurveEditor.tsx`, `apps/editor/src/state/edits.ts`, `apps/editor/src/lib/snap.ts`

## Context

Phase 4 makes the timeline a working tool: a bezier graph editor, several keys at once, copy and paste, snapping and markers. Markers are document data, so they change the schema.

## Decisions

| Topic               | Rule                                                                                                                                                                                                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema v2           | Each timeline has `markers: { id, t, label }[]`: integer ms, a 1–40 character trimmed label, ids unique within the timeline. It defaults to `[]`. `schemaVersion` is 2.                                                                                                                                                                           |
| Migration           | `MIGRATIONS[1]` adds `markers: []` to every timeline. v1 files open unchanged otherwise; an editor at v1 refuses v2 files with the existing "newer than this editor supports" message.                                                                                                                                                            |
| Markers in exports  | Markers become engine labels: GSAP `timeline.addLabel(name, seconds)` and Motion sequence labels `{ name, at }`. Both live players add them too. They change no motion, so parity is unaffected; projects without markers export exactly as before.                                                                                               |
| Graph editor        | The inspector draws the segment's cubic-bezier in a 160 px unit square with 48 px above and below, so y can range −0.3 to 1.3. Both control points drag, or move with the arrow keys (0.01, Shift 0.1). Values round to 0.01. Dragging a preset turns it into a custom curve. Each drag or nudge burst is one undo step.                          |
| Graph round-trip    | Parity tests run both engines on three seeded sets of 12 random curves drawn from the editor's range and grid, alongside the samples and the coverage project.                                                                                                                                                                                    |
| Selection           | Keys are selected as a set (`selectedKeys`), possibly across tracks and layers. Click selects one, Shift-click toggles, and a box drag in empty track time selects every key whose centre is inside (Shift adds). A click without a drag moves the playhead.                                                                                      |
| Moving several keys | Every selected key moves by the same delta. `clampKeysDelta` limits the delta so no key crosses or lands on an unselected neighbour or goes below 0; selected keys on one track move together and keep their order. A drag is one undo step.                                                                                                      |
| Snapping            | On by default, toggled with the magnet in the markers lane. Key and marker drags snap within 8 screen pixels to the playhead, markers, other keys and footage lines (every half second). A dashed blue-pencil guide shows the snap.                                                                                                               |
| Copy and paste      | ⌘C copies the selected keys, relative to the earliest, grouped by property. ⌘V pastes onto the selected layer at the playhead: onto its existing track for each property, or a new one. A pasted key replaces one already at that time. Colour keys only paste onto colour properties. The clipboard is in the session, not the system clipboard. |
| Marker editing      | M (or the flag button) adds "Marker n" at the playhead. Drag moves it with snapping, double-click or Enter renames it, Delete removes the selected one.                                                                                                                                                                                           |

## Consequences

- Old files keep opening; files saved now need this editor or later.
- Labels give exported code named points to `seek`, `play` or `tweenTo`, which is the base for the hover and scroll triggers in v0.3.
- Remaining v0.2 timeline ideas (zoom, keyframe value graphs, nested timelines) are not in Phase 4.
