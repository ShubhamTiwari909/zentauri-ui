---
"@motion-studio/core": major
"@motion-studio/engines": major
"@motion-studio/exporters": major
---

First release: the packages behind the Motion Studio editor, for use in your own tools and builds.

- `@motion-studio/core` reads, validates and migrates project files (schema version 7), and samples them with the reference player that every engine is tested against.
- `@motion-studio/engines` plays a project on real DOM nodes with GSAP, Motion or the Web Animations API, and says which features each engine plays exactly, approximates or can't play.
- `@motion-studio/exporters` turns a project into code that runs as it is: Vanilla, React, Vue, Svelte or Astro; plain CSS, Tailwind or CSS Modules; GSAP, Motion, the Web Animations API or CSS keyframes; JavaScript or TypeScript. It can also format the files and zip them.

ESM only, with type declarations. GSAP 3.15.1 or later and Motion 15.0.1 or later are peer dependencies of `@motion-studio/engines`.
