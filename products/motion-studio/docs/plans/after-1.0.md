# Plan: after 1.0

- **Status:** Proposed, for review
- **Date:** 2026-12-09
- **Scope:** the "Later" items from the product plan, and the gaps left by Phase 9 (ADRs 0015–0017)

This plans five areas. Each section says what it is, how it would work in this codebase, what it changes, how it is tested, its rough size, and the decisions it needs. A suggested order is at the end. Sizes are relative to the work done so far: **S** is a few days, **M** one to two weeks, **L** two to four weeks, **XL** more. They are estimates for planning, not commitments.

## Ground rules that shape every item

These hold for everything below, because they are what make the product trustworthy (PRODUCT.md):

- **Schema first.** New capabilities are project data, validated by the schema, with a migration when the version moves.
- **Never silently wrong.** A target that can't express something says so before export (capability flags in `packages/engines/src/capabilities.ts`).
- **Prove before widening.** A new engine or target lands with parity tests against the reference player and end-to-end tests of its exports.
- **Local-first.** The editor keeps working with no server and no account.

## 0. Groundwork the rest depends on

**Done** (ADR 0020): adapters, browser parity tests, a pairwise matrix and a sharded end-to-end job. Pull requests still run the full matrix until question 7 is decided.

Two things come first, because several items below would otherwise each pay for them.

| Item                 | What and why                                                                                                                                                                                                                                                                                                                                                                                        | Size |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| Target adapters      | The exporters branch on the framework in 15 places and on the engine in 13. Adding Vue, Svelte, WAAPI, CSS keyframes, SCSS and CSS Modules to that would multiply the branches. Refactor into one adapter per framework, styling and engine, each owning its files, markup flavour, lookups and code. This is also the seam a plugin API would expose (section 1).                                  | M    |
| Test matrix strategy | 24 targets today; with two more frameworks, two more engines and two more stylings it would be 5 × 4 × 4 × 2 = 160, too slow to build and run on every pull request. Proposed: on each pull request, every adapter on at least one sample, and every pair of adapters on a representative sample (pairwise coverage); the full matrix nightly and before a release. Shard the end-to-end job in CI. | S–M  |
| Browser parity tests | Parity tests run in jsdom, which has no Web Animations API or CSS animation engine. Run engine parity in a real browser (Vitest browser mode with Playwright), seeking each animation and reading computed styles. Needed for section 2.                                                                                                                                                            | M    |

## 1. Ecosystem

### 1a. Vue and Svelte exports — size L

**Done** (ADR 0021), with an example app each.

- **How:** two new framework adapters. Vue as a single-file component (`<template>`, `<script setup>`, `<style scoped>`); Svelte as a `.svelte` component (Svelte 5 runes). Both start the animation when mounted and clean up when unmounted, using the same engine code as the Vanilla and Astro exports, so GSAP and Motion both work without framework-specific packages. Each ships as a Vite project with `vue-tsc` or `svelte-check` for TypeScript.
- **Changes:** exporters only; no schema change. Scoped styles work like Astro's (ADR 0014's project-scoped classes still apply).
- **Tests:** export snapshots; end-to-end runs on the matrix strategy above; an example app each in `examples/`.
- **Risks:** server rendering in Nuxt and SvelteKit (the animation must only touch the DOM in the browser); keeping the generated code idiomatic in each framework.

### 1b. Plugin API — size XL, in steps

The risk here is running other people's code inside an editor that holds people's projects. Proposed steps:

1. **Package API (M).** Once the 1.0 npm packages exist, document the adapter interfaces from section 0 as a public API, so anyone can write an export target or preset pack as an npm package and use it from Node or a build. No code runs in the editor.
2. **Declarative packs in the editor (M).** Preset packs and sample packs as JSON files, validated by the schema, loaded by file or URL. Data only, so nothing executes.
3. **Code plugins in the editor (L, later).** Only in a sandboxed iframe or worker with a narrow message API and no access to the project library. Needs a security review first.

- **Decision needed:** whether step 3 is wanted at all. Please confirm the approach with your security team before it starts.

### 1c. Community gallery — size M, plus moderation

- **How, without a backend:** a gallery page on the docs site, built from a folder of `.motionstudio.json` files in a public repository. People submit by pull request; maintainers review. Each entry has a preview recorded from the reference player and an **Open in editor** link. That needs the editor to open a project from a URL, which is a small feature of its own.
- **Decisions needed:** the licence submissions are shared under, which your legal team should confirm; rules for embedded images, since a project file can carry photos of people; and who moderates. Depends on the docs site being hosted.

## 2. Engines: Web Animations API and CSS keyframes

Both give exports with no animation library at all. Both need the browser parity tests from section 0.

### 2a. Web Animations API — size L

**Done** (ADR 0022), with a preview engine in the editor.

- **How:** an engine adapter that calls `element.animate()` per element and property. Transforms use the individual `translate`, `rotate` and `scale` properties, which the browser composes in the same order as the schema (translate, rotate, scale), so each can animate on its own keys. Springs and custom curves become CSS `linear()` easing, sampled from the reference curve; beziers stay `cubic-bezier()`. Filters and Draw animate their CSS variables, registered with `@property` so they interpolate. Stagger is a delay per child. Hover, click and in-view need a little JavaScript, as with GSAP and Motion today. Scroll timelines use scroll-driven animations where the browser has them, and a small scroll handler elsewhere.
- **Capabilities:** path morphing animates `d`, which not every browser animates, so it would be flagged as unsupported there.
- **Editor:** a WAAPI preview beside Reference, GSAP and Motion.

### 2b. CSS keyframes — size L

**Done** (ADR 0023). Load timelines are pure CSS; a project with only load timelines exports no script. Scroll uses the small script too (see decision 3).

- **How:** `@keyframes` per element and property in the stylesheet, with `animation-delay` for stagger and `linear()` for springs. Load timelines need no JavaScript at all. Scroll timelines can use `animation-timeline: scroll()/view()` where supported.
- **Limits, flagged before export:** hover that reverses from wherever it is on leave can't be expressed in pure CSS, and click toggles need JavaScript. Proposed: CSS for load and scroll, a tiny optional script for interactions, and a clear message when a project needs it.
- **Decided:** a small script for interactions is acceptable; load and scroll stay pure CSS.

## 3. Styling

### 3a. Design tokens and CSS variables — size L, schema v7

- **How:** project-level token sets (colours, radii, shadows, font sizes, spacing) in the schema. A style field can refer to a token instead of a literal value. The sampler resolves tokens, so animation is unchanged. Exports declare tokens as CSS custom properties on the stage, or on `:root` when asked, and use `var()`. Tailwind exports put them in `@theme`, so they become utilities.
- **Import tokens:** paste CSS variables, a Tailwind theme or a W3C design-tokens JSON file, so exports use the site's own tokens.
- **Editor:** a Tokens panel; colour and number fields can pick a token.
- **Tests:** static-style comparison across targets with tokens; a sample that uses them.

### 3b. CSS Modules and SCSS — size M

**CSS Modules done** (ADR 0021), for React and Vue. SCSS still waits on question 4.

- **CSS Modules:** a styling option for React (and Vue and Svelte where people use them). Class names come from the module; data attributes still do the targeting, so the animation code doesn't change. Worth doing.
- **SCSS:** adds little over plain CSS unless tokens become SCSS variables. Proposed: do it after tokens, as a thin layer (tokens as SCSS variables, nesting per stage), or skip it.
- **Decision needed:** whether SCSS is still wanted once tokens and CSS Modules exist.

## 4. Import

Import is lossy by nature. Every import shows a report of what it kept, approximated or dropped, in keeping with "never silently wrong".

### 4a. HTML and CSS — size L

- **How:** paste HTML and CSS, or open a file. It renders in a sandboxed iframe with scripts disabled; each element's box and computed styles become layers with frames and the schema's style fields; text becomes text layers, `<img>` image layers and inline SVG path layers.
- **Limits:** flex and grid layouts become fixed positions; pseudo-elements, unsupported properties and remote images that block cross-origin reads are listed in the report. Remote images can be embedded only when the browser allows it; otherwise the report asks for the file.

### 4b. GSAP and Motion code — size L

- **How:** run the code against the imported HTML in a sandboxed iframe with recording versions of GSAP and Motion that note every tween, timeline, ease, stagger and trigger instead of trusting static parsing. The recording maps onto tracks, keys, eases (including springs) and trigger timelines.
- **Limits:** computed or random values are captured as they came out on that run; callbacks, plugins we don't model, and DOM changes the code makes itself go in the report.
- **Security:** user code runs only in the sandbox, with no network and no access to the editor's storage. Worth a review with your security team.

### 4c. React components — size L, after the npm packages

- **How:** not inside the editor, which can't safely build and run someone's components. A command-line tool from the npm packages renders a component in the user's own project (server rendering, with their styles), captures HTML and CSS, and feeds that into 4a. Animation code in the component can be captured with 4b's recorder in a browser run.
- **Depends on:** the 1.0 npm packages.

## 5. Gaps from Phase 9

### 5a. Lock and hide layers — size S

**Done** (ADR 0019): hidden layers are left out of exports.

- **How:** per-layer `locked` and `hidden` flags stored in the project file (schema v7), as editor state. Locked layers ignore clicks and drags on the canvas, so a background container stays put while you work on what's in front of it; hidden layers aren't drawn. The Layers panel gets a lock and an eye per row, and the right-click menu gets both.
- **Decision needed:** whether hidden layers are left out of exports (as design tools usually do) or exported anyway. If left out, their tracks are dropped, and the export report says so.

### 5b. Parallax across, and by pointer — size S, then M

**Sideways drift done** (ADR 0019). Pointer parallax is still to come.

- **Across (S):** a direction per layer: down (today), across, or an angle, using X and Y tracks in the same Parallax timeline. No schema change.
- **By pointer (M, optional):** layers drifting with the mouse is a different trigger (pointer position), needing a schema trigger type, a small runtime in exports and reduced-motion handling.
- **Decision needed:** whether "across" means sideways drift on vertical scroll, pointer parallax, or both.

### 5c. Split text by line — size S, then M

**By line breaks done** (ADR 0019). Wrapped lines are still to come.

- **By your line breaks (S):** lines are the text's explicit line breaks, so the editor and exports agree exactly. One more `by` value.
- **By wrapped line (M):** lines that the browser wraps depend on fonts and width, so they have to be measured at runtime, after fonts load, and again on resize, in the editor and in every export. Harder to keep identical everywhere, so it comes after the line-break version.

### 5d. Following a path that moves — size M

**Done** (ADR 0019).

- **How:** today's baking (ADR 0017) reads the path's static outline. Instead, at each sample time, take the path's own animated values (X, Y, scale, rotation and morph) at that moment, transform the outline, and place the layer on it. All in core's baking step, so engines are unchanged.
- **Limit:** only when the path animates in the same timeline as the follower; a path animated by another timeline (for example on hover) would be reported.

## Suggested order

| Step | Contents                                                                                                                      | Why here                                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1    | 1.0 release (npm packages, release workflow). Built (ADR 0018); publishing waits on the name check, licence and GitHub remote | Unblocks the package API, React import and the gallery's hosting |
| 2    | Section 0 groundwork; gaps 5a, 5b across, 5c by line breaks, 5d. Done (ADR 0019, 0020)                                        | Quick wins on today's code while the adapters land               |
| 3    | Vue and Svelte (1a); CSS Modules (3b). Done (ADR 0021)                                                                        | First users of the adapters                                      |
| 4    | Web Animations API (2a), then CSS keyframes (2b). Done (ADR 0022, 0023)                                                       | Share the browser parity harness                                 |
| 5    | Design tokens (3a), then SCSS if still wanted                                                                                 | A schema change, best after the engines settle                   |
| 6    | HTML and CSS import (4a), then code import (4b), then React (4c)                                                              | Each builds on the one before                                    |
| 7    | Package API and declarative packs (1b steps 1–2); gallery (1c)                                                                | Needs stable public APIs and a hosted site                       |
| 8    | Pointer parallax (5b), wrapped-line split (5c), code plugins (1b step 3)                                                      | The riskiest or least certain; after review                      |

## Decisions needed before starting

1. ~~Hidden layers: left out of exports, or exported anyway (5a)?~~ Left out, as recommended (ADR 0019). Say if you'd rather export them.
2. ~~Parallax "across": sideways drift, pointer parallax, or both (5b)?~~ Sideways drift is built (ADR 0019); pointer parallax stays in step 8.
3. ~~CSS keyframes: strictly no JavaScript, or a small script for interactions (2b)?~~ A small script is fine (decided 2026-12-10). As built (ADR 0023), CSS plays load timelines with no script, and a short script plays hover, click, in-view and scroll: scroll-driven CSS can't match ScrollTrigger's start and end lines and pinning exactly, and isn't in every browser yet. Say if you'd rather scroll were pure CSS where the browser supports it.
4. SCSS: still wanted once tokens and CSS Modules exist (3b)?
5. Plugins: are code plugins in the editor wanted at all, or packages and data packs only (1b)? Please confirm with your security team.
6. Gallery: submission licence and moderation (1c). Please confirm the licence with your legal team.
7. Tests: is a nightly full matrix, with pairwise coverage on pull requests, acceptable (section 0)?
