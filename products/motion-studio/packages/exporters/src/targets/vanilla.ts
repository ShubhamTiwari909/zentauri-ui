import { behaviorSource, controls } from "../behavior";
import { stageMarkup } from "../markup";
import {
  ANIMATION_CSS_NOTE,
  file,
  htmlPage,
  indented,
  pageCss,
  TRIGGER_SCRIPT_NOTE,
  viteConfig,
  viteScripts,
  viteTsconfig,
} from "./shared";
import type { FrameworkAdapter, Target } from "./types";

const buildFree = ({ styling, ts }: Target) => styling.buildFree && !ts;

/**
 * Vanilla (ADR 0003, 0007): a page with an ES module. With plain CSS and JavaScript it runs as it
 * is, the engine loading from a CDN through an import map; otherwise Vite builds it.
 */
export const vanilla: FrameworkAdapter = {
  id: "vanilla",
  label: "plain HTML and an ES module",
  scriptFreeLabel: "plain HTML",
  runtime: "module",
  stylings: ["css", "tailwind"],
  buildFree,

  layout(project, target) {
    const hasControls = controls(project).length > 0;
    const { styling, engine, ts, options } = target;
    const classes = styling.classes(project, engine.startingState);
    const markup = stageMarkup(project, "html", classes, { tag: "section" });
    // The element that holds the animation, which another page copies.
    const copyMarkup =
      classes.pin !== undefined
        ? "the `<div>` with `data-ms-pin` from `index.html`, which holds the animation,"
        : "the `<section>` with `data-ms-stage` from `index.html`";
    // A stylesheet page centres the stage with a few page rules, kept out of the stylesheet
    // another page copies. A utilities page keeps them in its entry, which another page doesn't need.
    const pageStyle = styling.utilities
      ? []
      : [
          `<style>`,
          `  /* The page around the animation. Your own page doesn't need these rules. */`,
          ...indented(pageCss(project)),
          `</style>`,
        ];
    // CSS keyframes play from their own stylesheet, and need a script only for triggers.
    const animationCss = engine.stylesheet(project);
    const script = engine.script(project);
    const scriptNote = animationCss
      ? `${TRIGGER_SCRIPT_NOTE} It exports \`destroy()\`.`
      : "The animation, an ES module. It exports `timeline` and `destroy()`.";
    const startingNote = (long: boolean) =>
      engine.startingState
        ? long
          ? ` It also holds each element's first keyframe, so nothing flashes before ${engine.name}'s first frame.`
          : " It also holds each element's first keyframe."
        : "";

    if (!styling.utilities && buildFree(target)) {
      // An engine with nothing to load (the Web Animations API) needs no import map.
      const map = engine.importMap(project);
      const imports =
        Object.keys(map).length > 0
          ? [
              `<script type="importmap">`,
              ...JSON.stringify({ imports: map }, null, 2)
                .split("\n")
                .map((line) => `  ${line}`),
              `</script>`,
            ]
          : [];
      return {
        main: script ? "animation.js" : "animation.css",
        buildFree: true,
        copy: [
          ...(hasControls ? ["behavior.js"] : []),
          "styles.css",
          ...(animationCss ? ["animation.css"] : []),
          ...(script ? ["animation.js"] : []),
        ],
        copyMarkup,
        files: [
          ...(hasControls
            ? [file("behavior.js", "js", behaviorSource(project), "Native control interactions.")]
            : []),
          ...(script
            ? [file("animation.js", "js", engine.module(project, false), scriptNote)]
            : []),
          ...(animationCss ? [file("animation.css", "css", animationCss, ANIMATION_CSS_NOTE)] : []),
          file(
            "index.html",
            "html",
            htmlPage(
              project,
              [
                `<link rel="stylesheet" href="./styles.css" />`,
                ...(animationCss ? [`<link rel="stylesheet" href="./animation.css" />`] : []),
                ...pageStyle,
                ...imports,
                ...(script ? [`<script type="module" src="./animation.js"></script>`] : []),
              ],
              markup,
            ),
            imports.length > 0
              ? "The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window, and the import map loads the engine from jsDelivr."
              : "The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.",
          ),
          file(
            "styles.css",
            "css",
            styling.stylesheet(project, engine.startingState),
            `The animation's layout and styles, one class per element.${startingNote(true)}`,
          ),
        ],
      };
    }

    const ext = options.language;
    const config = viteConfig(target, null);
    return {
      main: script ? `src/animation.${ext}` : "src/animation.css",
      buildFree: false,
      copy: [
        ...(script ? [`src/animation.${ext}`] : []),
        ...(animationCss ? ["src/animation.css"] : []),
        ...(styling.utilities ? [] : ["src/styles.css"]),
      ],
      copyMarkup,
      files: [
        ...(script
          ? [file(`src/animation.${ext}`, ext, engine.module(project, ts), scriptNote)]
          : []),
        ...(animationCss
          ? [file("src/animation.css", "css", animationCss, ANIMATION_CSS_NOTE)]
          : []),
        file(
          "index.html",
          "html",
          htmlPage(
            project,
            [
              `<link rel="stylesheet" href="/src/styles.css" />`,
              ...(animationCss ? [`<link rel="stylesheet" href="/src/animation.css" />`] : []),
              ...pageStyle,
              ...(script ? [`<script type="module" src="/src/animation.${ext}"></script>`] : []),
            ],
            markup,
          ),
          styling.utilities
            ? `The page, styled with ${styling.notes.markup}. Each element carries \`data-ms-id\`, which the animation targets.`
            : "The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.",
        ),
        styling.utilities
          ? file(
              "src/styles.css",
              "css",
              styling.entry(project),
              `${styling.notes.entry} ${styling.notes.ownPage}`,
            )
          : file(
              "src/styles.css",
              "css",
              styling.stylesheet(project, engine.startingState),
              `The animation's layout and styles, one class per element.${startingNote(false)}`,
            ),
        ...(config ? [config] : []),
        // A CSS keyframes page with no script and no Vite config has no TypeScript to check.
        ...(ts && (script || config) ? [viteTsconfig(false, config !== null)] : []),
      ],
    };
  },

  manifest: ({ styling, engine, ts }, layout) =>
    layout.buildFree
      ? { scripts: { dev: "serve ." }, dependencies: [], devDependencies: ["serve"] }
      : {
          // Type-checked only if there is TypeScript to check (see layout()).
          scripts: viteScripts(ts && layout.files.some((f) => f.path === "tsconfig.json")),
          dependencies: engine.packages("module"),
          devDependencies: [
            "vite",
            ...styling.packages,
            ...(ts && layout.files.some((f) => f.path === "tsconfig.json")
              ? (["typescript"] as const)
              : []),
          ],
        },

  usage: () => [],
};
