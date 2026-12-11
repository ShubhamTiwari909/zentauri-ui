# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + TypeScript + Tailwind CSS v4 for the editor; pnpm workspaces + Turborepo; Zustand for state; Zod for schema validation; Vitest for unit tests; Playwright for browser tests. Confirmed by the user on 2026-12-07, taken from the MVP product plan.

## Users

Two audiences with equal priority:

- **Frontend developers** who need production animation code for React, Astro or Vanilla sites and would otherwise hand-write GSAP or Motion timelines.
- **Designers** who author motion and hand the exported code to engineers.

Both use the editor in a working session at a desktop browser: build an animation, preview it, export it, paste it into a real project.

## Product Purpose

Motion Studio is a browser-based animation IDE. An animation is created once, previewed the same way across engines, and exported as clean, working code for the user's chosen framework, styling system and animation engine. Success for the MVP: one animation exports to GSAP or Motion, as Vanilla or React, and the exported code runs on its own.

## Positioning

The editor stores animations in its own engine-independent schema, not in GSAP or Motion objects. Engines and frameworks are adapters around that schema, and a reference player checks every engine against the same values. The product tells the user before export when a target can't express a feature, rather than generating code that is silently wrong.

## Operating Context

- Runs entirely in the browser: no account, no backend, no database.
- Projects are saved as `.motionstudio.json` files and autosaved locally.
- Output is copied or downloaded into the user's own codebase.
- Open source (MIT proposed).

## Capabilities and Constraints

- MVP (v0.1) engines: GSAP and Motion. Targets: Vanilla HTML/CSS/JS and React (JSX). Styling: plain CSS. Language: JavaScript.
- Later releases add TypeScript, Astro, Tailwind output, triggers, springs, SVG and presets (see the MVP product plan).
- The name "Motion Studio" is a working name: keep it in one config constant and keep npm packages private until a name and trademark check is done.
- GSAP licence: the user confirmed on 2026-12-07 that their legal team has cleared using GSAP, including inside the editor for live preview.

## Evidence on Hand

- The MVP product plan (Claude Doc "Motion Studio — MVP Product Plan").
- No users, testimonials, benchmarks or press exist yet. Do not fabricate any.

## Product Principles

1. Schema first: every editor action writes to the project document; nothing talks to an engine directly.
2. Never silently wrong: unsupported features are surfaced before export.
3. The generated code is the product: readable, idiomatic, cleans up after itself, runs without Motion Studio.
4. Local-first: create, preview, save and export work with no server.
5. Prove before widening: new engines, targets and features land only with parity tests.

## Accessibility & Inclusion

Editor controls must be keyboard-operable and respect `prefers-reduced-motion` in the editor chrome; generated code honours reduced motion.
