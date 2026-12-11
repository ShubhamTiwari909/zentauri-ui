import { generateCss } from "../css";
import { cssClasses } from "../markup";
import { tailwindClasses, tailwindEntryCss } from "../tailwind";
import type { StylesheetStyling, UtilityStyling } from "./types";

/** Plain CSS: one class per element and a stylesheet of the animation's own rules (ADR 0014). */
export const css: StylesheetStyling = {
  id: "css",
  label: "plain CSS",
  utilities: false,
  modules: false,
  buildFree: true,
  classes: (project) => cssClasses(project),
  stylesheet: (project, startingState) => generateCss(project, { page: false, startingState }),
  plugin: null,
  packages: [],
  readmeStep: null,
};

/**
 * Tailwind CSS v4 (ADR 0007): the same declarations as utility classes and arbitrary values in
 * the markup, and an entry stylesheet that loads Tailwind and centres the page.
 */
export const tailwind: UtilityStyling = {
  id: "tailwind",
  label: "Tailwind CSS v4 utility classes",
  utilities: true,
  buildFree: false,
  classes: (project, startingState) => tailwindClasses(project, startingState),
  entry: (project) => tailwindEntryCss(project),
  notes: {
    markup: "Tailwind utility classes",
    entry: "Loads Tailwind and centres the animation in the window.",
    ownPage: "Your own page only needs Tailwind.",
  },
  plugin: {
    name: "Tailwind",
    import: `import tailwindcss from "@tailwindcss/vite";`,
    call: "tailwindcss()",
  },
  packages: ["tailwindcss", "@tailwindcss/vite"],
  readmeStep: `Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.`,
};

/**
 * CSS Modules (ADR 0021): the plain CSS stylesheet as a module, its classes bound in the markup,
 * so they're local to the component. React and Vue export it; data-ms-id still does the
 * targeting, so the animation code is the same.
 */
export const modules: StylesheetStyling = {
  id: "modules",
  label: "CSS Modules",
  utilities: false,
  modules: true,
  buildFree: false,
  classes: (project) => cssClasses(project),
  stylesheet: (project, startingState) => generateCss(project, { page: false, startingState }),
  plugin: null,
  packages: [],
  readmeStep: "Your bundler needs CSS Modules, which Vite and most other bundlers support.",
};
