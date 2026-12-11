# @motion-studio/engines

Engine adapters that play a Motion Studio project, each behind the core `AnimationPlayer` contract and each declaring capability flags (`native`, `approximated` or `none`).

```sh
npm install @motion-studio/engines
```

GSAP (3.15.1 or later) and Motion (15.0.1 or later) are peer dependencies, so your app and the players share one copy of each. npm and pnpm install them for you.

```js
import { loadProject } from "@motion-studio/core";
import { createGsapPlayer } from "@motion-studio/engines";

const result = loadProject(projectFile);
if (!result.ok) throw result.error;
const player = createGsapPlayer({
  project: result.project,
  resolveTarget: (id) => stage.querySelector(`[data-ms-id="${id}"]`),
});
player.play();
```

| Adapter | Plan                 | Player               | Notes                                                |
| ------- | -------------------- | -------------------- | ---------------------------------------------------- |
| GSAP    | `planGsapTimeline`   | `createGsapPlayer`   | CustomEase curves, `gsap.context` cleanup (ADR 0003) |
| Motion  | `planMotionSequence` | `createMotionPlayer` | Explicit beziers, sRGB colour mixer (ADR 0004)       |

The plans describe each engine's animation once; the players build them on DOM nodes and the exporters print them as code. Parity tests (`src/*/parity.test.ts`) check both engines against the reference engine on every sample project and a coverage project.

ESM only, with types included. The documentation's Packages guide covers all three packages.
