# ADR 0027: Deterministic procedural motion

The editor and MCP bake one bounded request into a new load timeline and ordinary shapes. An explicit review precedes the revision-checked commit. All layers are new and one undo removes the entire bake. Existing v11 project files and old migrations stay unchanged. The physical parameters live in the request, so keep it to generate variants.

## Editor walkthrough

1. Open **Procedural motion** in the inspector. Play the Bounce preset or scrub from 0 to 1500 ms, then back to 750 ms. Return to 0 and 750 again. The readout should repeat. With a 200 px floor, the ball travels 50 px right and 100 px down in the first 500 ms.
2. Select Orbit to preview 30 particles. Reroll changes the seed explicitly. Review the keys, approximate compact file size and measured error. Apply and inspect the new timeline. Undo restores the original layers.
3. Select Confetti. Set the budget to 30 and review to see a rejection. Restore 20000 and apply. Try the exported site with reduced motion. The final frame omits the burst. Manual scrubbing stays available.

## Sampling contract

Use `sampleSimulation(spec, timeMs, recordedInputs)` for isolated frames, or reuse `createSimulation(spec)` for playback. Positions are offsets in local CSS pixels relative to the center at the requested origin. Velocities are px/s and accelerations px/s². Positive Y points down. Finite seeks clamp to the clip.

Version 1 evaluates constant acceleration over 120 Hz steps, splitting at recorded impulses. Each axis integrates displacement as v Δt + a Δt² / 2. Solve the quadratic for outward wall and floor hits and reflect the normal velocity using restitution. Stop after eight contacts per axis per segment and settle outgoing speeds below 2 px/s. These are particle center constraints. A spring uses stiffness 80 and default linear drag 12. Inertia defaults to drag 3. Signed radial force uses a minimum denominator of 1 px and vanishes at the center. Total acceleration is capped at 8000 px/s² per axis.

The final fractional step uses a copy. Checkpoints every 30 ticks store position, velocity, local time and event cursor. Lifetime and random draws are derived from local time and immutable settings. Seed, particle index and draw number address an integer hash directly, so seeking consumes no shared random state. Editing recorded releases invalidates checkpoints from the earliest affected time. Convert recorded pointer events with `recordedReleases`. Orbit, wave and smooth value noise are analytic and reject dynamic inputs.

## Delivery and limits

Requests accept 1–200 particles, 100–10000 ms, up to 64 releases and at most 20000 keys. The editor runs planning in a disposable worker and terminates it on cancellation, changes or close. MCP uses the bounded synchronous planner. A rejected bake changes nothing. The size estimate covers only compact generated layer and timeline data.

Reduction preserves sampled turns, rest transitions, fade boundaries, releases and integer times bracketing collisions. The report retains full precision impact times because project keys use integer milliseconds. Split segments at worst deviation until standard (0.32 px) or fine (0.12 px) sampling tolerance. Verify at 2 ms intervals, candidate keys and exact contacts. Reject measured errors over 0.5 px or 0.01 opacity. These are sampled bounds. A rapidly changing path may require a slower movement or fewer particles. No arbitrary scripts, live forces, infinite emission or depth projection are supported.

The exported project needs no simulation code. Target-specific script requirements still apply to ordinary load tracks. To roll back creation, hide the inspector entry and disable the bake operation. Existing keyframes continue to play, and the versioned sampler can still evaluate saved requests.
