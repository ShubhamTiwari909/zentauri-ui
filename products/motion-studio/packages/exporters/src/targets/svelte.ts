import { stageMarkup } from "../markup";
import { componentName, slug } from "../naming";
import { TYPESCRIPT_6 } from "../versions";
import {
  ANIMATION_CSS_NOTE,
  file,
  htmlPage,
  indented,
  json,
  pageCss,
  TRIGGER_SCRIPT_NOTE,
  viteConfig,
  type VitePlugin,
  viteScripts,
} from "./shared";
import type { FrameworkAdapter } from "./types";

const SVELTE_PLUGIN: VitePlugin = {
  name: "Svelte",
  import: `import { svelte } from "@sveltejs/vite-plugin-svelte";`,
  call: "svelte()",
};

/**
 * Svelte 5 (ADR 0021): a component whose markup is the stage, with Svelte's scoped styles or
 * Tailwind. An $effect calls the animation module's play() on the stage once it's on the page,
 * and Svelte calls what play() returns when the component goes. Effects only run in the browser,
 * so the component renders on a server (SvelteKit) too. A Vite app mounts it.
 */
export const svelte: FrameworkAdapter = {
  id: "svelte",
  label: "a Svelte component",
  runtime: "mount",
  stylings: ["css", "tailwind"],

  layout(project, target) {
    const { styling, engine, ts, options } = target;
    const name = componentName(project.project.name);
    const ext = options.language;
    const script = `src/scripts/${slug(project.project.name)}.${ext}`;
    const classes = styling.classes(project, engine.startingState);
    // CSS keyframes play from a stylesheet the component imports, and need a script only for
    // triggered timelines.
    const animationCss = engine.stylesheet(project);
    const hasScript = engine.script(project);
    const css = `src/${name}.animation.css`;
    const markup = stageMarkup(project, "svelte", classes, {
      tag: "section",
      ...(hasScript && { extra: " bind:this={stage}" }),
    });
    const style = styling.utilities
      ? []
      : [``, `<style>`, ...indented(styling.stylesheet(project, engine.startingState)), `</style>`];
    const config = viteConfig(target, SVELTE_PLUGIN)!;
    return {
      main: hasScript ? script : css,
      buildFree: false,
      copy: [`src/${name}.svelte`, ...(animationCss ? [css] : []), ...(hasScript ? [script] : [])],
      files: [
        ...(hasScript
          ? [
              file(
                script,
                ext,
                engine.mountModule(project, ts),
                animationCss
                  ? `${TRIGGER_SCRIPT_NOTE} It exports \`play(stage)\`, which returns what stops it.`
                  : "The animation, an ES module. It exports `play(stage)`, which returns what stops it.",
              ),
            ]
          : []),
        ...(animationCss ? [file(css, "css", animationCss, ANIMATION_CSS_NOTE)] : []),
        file(
          `src/${name}.svelte`,
          "svelte",
          [
            ts ? `<script lang="ts">` : `<script>`,
            ...(hasScript
              ? [`  import { play } from "./scripts/${slug(project.project.name)}";`]
              : []),
            ...(animationCss ? [`  import "./${name}.animation.css";`] : []),
            ...(hasScript
              ? [
                  ``,
                  ts ? `  let stage: HTMLElement;` : `  let stage;`,
                  ``,
                  `  // Plays once the stage is on the page; Svelte calls what play() returns when it leaves.`,
                  `  $effect(() => play(stage));`,
                ]
              : []),
            `</script>`,
            ``,
            ...markup,
            ...style,
            ``,
          ].join("\n"),
          `${styling.utilities ? `The component, styled with ${styling.notes.markup}.` : "The component, with its scoped styles."} ${
            hasScript
              ? "It plays once mounted and stops when it goes."
              : "It imports the stylesheet that plays it."
          }`,
        ),
        file(
          `src/main.${ext}`,
          ext,
          [
            `import { mount } from "svelte";`,
            `import ${name} from "./${name}.svelte";`,
            `import "./index.css";`,
            ``,
            `mount(${name}, { target: document.getElementById("app")${ts ? "!" : ""} });`,
            ``,
          ].join("\n"),
          "Mounts the component into the page.",
        ),
        styling.utilities
          ? file("src/index.css", "css", styling.entry(project), styling.notes.entry)
          : file("src/index.css", "css", pageCss(project), "Centres the animation in the window."),
        file(
          "index.html",
          "html",
          htmlPage(
            project,
            [],
            [`<div id="app"></div>`, `<script type="module" src="/src/main.${ext}"></script>`],
          ),
          "The page the app mounts into.",
        ),
        config,
        ...(ts
          ? [
              file(
                "tsconfig.json",
                "json",
                json({
                  compilerOptions: {
                    target: "ES2022",
                    lib: ["ES2022", "DOM", "DOM.Iterable"],
                    module: "ESNext",
                    moduleResolution: "bundler",
                    verbatimModuleSyntax: true,
                    strict: true,
                    noEmit: true,
                    isolatedModules: true,
                    skipLibCheck: true,
                    types: ["svelte", "vite/client"],
                  },
                  include: ["src/**/*.ts", "src/**/*.svelte", "vite.config.ts"],
                }),
                "TypeScript settings, strict. svelte-check checks the components too.",
              ),
            ]
          : []),
      ],
    };
  },

  manifest: ({ styling, engine, ts }) => ({
    scripts: {
      ...viteScripts(false),
      ...(ts && { build: "svelte-check && vite build" }),
    },
    dependencies: engine.packages("mount"),
    // Svelte compiles the component away, so it's a build tool here, as in Svelte's own templates.
    devDependencies: [
      "vite",
      "svelte",
      "@sveltejs/vite-plugin-svelte",
      ...styling.packages,
      ...(ts ? (["typescript", "svelte-check"] as const) : []),
    ],
    versions: { typescript: TYPESCRIPT_6 },
  }),

  usage: (project) => {
    const name = componentName(project.project.name);
    return [
      "```svelte",
      `<script>`,
      `  import ${name} from "./${name}.svelte";`,
      `</script>`,
      ``,
      `<${name} />`,
      "```",
    ];
  },
};
