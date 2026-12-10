import { GSAP_ENGINE, MOTION_ENGINE } from "@motion-studio/engines";
import { GSAP_REACT_VERSION } from "./gsap-code";

/**
 * Package versions written into exported package.json files. Engines are pinned exactly: parity
 * is tested against these builds. Tooling takes the current minor and later patches. CI installs
 * these same versions and builds every export target with them.
 */
export const VERSIONS = {
  gsap: GSAP_ENGINE.packages[0]!.version,
  "@gsap/react": GSAP_REACT_VERSION,
  motion: MOTION_ENGINE.packages[0]!.version,
  react: "^19.3.1",
  "react-dom": "^19.3.1",
  "@types/react": "^19.3.3",
  "@types/react-dom": "^19.3.0",
  vite: "^8.4.1",
  "@vitejs/plugin-react": "^6.3.1",
  tailwindcss: "^4.3.5",
  "@tailwindcss/vite": "^4.3.5",
  typescript: "^7.0.2",
  astro: "^7.4.14",
  vue: "^3.5.47",
  "@vitejs/plugin-vue": "^6.1.1",
  "vue-tsc": "^3.4.1",
  svelte: "^5.60.2",
  "@sveltejs/vite-plugin-svelte": "^7.3.3",
  "svelte-check": "^4.7.9",
  serve: "^14.2.8",
} as const;

export type PackageName = keyof typeof VERSIONS;

/**
 * TypeScript for Vue and Svelte exports. vue-tsc and svelte-check run on TypeScript's JavaScript
 * API, which TypeScript 7 (the native compiler) doesn't have, so they stay on TypeScript 6.
 */
export const TYPESCRIPT_6 = "^6.0.3";
