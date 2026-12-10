import { stageMarkup } from "../markup";
import { componentName, slug } from "../naming";
import { TYPESCRIPT_6 } from "../versions";
import {
  ANIMATION_CSS_NOTE,
  file,
  htmlPage,
  json,
  pageCss,
  TRIGGER_SCRIPT_NOTE,
  viteConfig,
  viteScripts,
  type VitePlugin,
} from "./shared";
import type { FrameworkAdapter } from "./types";

const VUE_PLUGIN: VitePlugin = {
  name: "Vue",
  import: `import vue from "@vitejs/plugin-vue";`,
  call: "vue()",
};

/**
 * Vue (ADR 0021): a single-file component whose template is the stage, styled with scoped
 * styles, a CSS module or Tailwind. Once mounted it calls the animation module's play() on its
 * stage, and stops it before unmounting. The module touches nothing on import, so the component
 * renders on a server (Nuxt) too. A Vite app mounts it.
 */
export const vue: FrameworkAdapter = {
  id: "vue",
  label: "a Vue component",
  runtime: "mount",
  stylings: ["css", "tailwind", "modules"],

  layout(project, target) {
    const { styling, engine, ts, options } = target;
    const name = componentName(project.project.name);
    const ext = options.language;
    const script = `src/scripts/${slug(project.project.name)}.${ext}`;
    const modules = !styling.utilities && styling.modules;
    const classes = styling.classes(project, engine.startingState);
    // CSS keyframes play from a stylesheet the component imports, and need a script only for
    // triggered timelines.
    const animationCss = engine.stylesheet(project);
    const hasScript = engine.script(project);
    const css = `src/${name}.animation.css`;
    const markup = stageMarkup(
      project,
      "vue",
      modules ? { ...classes, attribute: (names) => `:class="$style['${names}']"` } : classes,
      { tag: "section", ...(hasScript && { extra: ` ref="stage"` }) },
    );
    const style = styling.utilities
      ? []
      : [
          ``,
          modules ? `<style module>` : `<style scoped>`,
          // Vue's convention: a block's contents sit flush, not indented.
          ...styling.stylesheet(project, engine.startingState).trimEnd().split("\n"),
          `</style>`,
        ];
    const config = viteConfig(target, VUE_PLUGIN)!;
    return {
      main: hasScript ? script : css,
      buildFree: false,
      copy: [`src/${name}.vue`, ...(animationCss ? [css] : []), ...(hasScript ? [script] : [])],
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
          `src/${name}.vue`,
          "vue",
          [
            ts ? `<script setup lang="ts">` : `<script setup>`,
            ...(hasScript
              ? [
                  `import { onBeforeUnmount, onMounted, ref } from "vue";`,
                  `import { play } from "./scripts/${slug(project.project.name)}";`,
                ]
              : []),
            ...(animationCss ? [`import "./${name}.animation.css";`] : []),
            ...(hasScript
              ? [
                  ``,
                  ts ? `const stage = ref<HTMLElement>();` : `const stage = ref();`,
                  ts ? `let stop: (() => void) | undefined;` : `let stop;`,
                  ``,
                  `// The animation plays once the stage is on the page, and stops before it leaves.`,
                  `onMounted(() => {`,
                  ts ? `  stop = play(stage.value!);` : `  stop = play(stage.value);`,
                  `});`,
                  `onBeforeUnmount(() => stop?.());`,
                ]
              : []),
            `</script>`,
            ``,
            `<template>`,
            ...markup.map((line) => `  ${line}`),
            `</template>`,
            ...style,
            ``,
          ].join("\n"),
          `${
            styling.utilities
              ? `The component, styled with ${styling.notes.markup}.`
              : modules
                ? "The component, with its CSS module."
                : "The component, with its scoped styles."
          } ${
            hasScript
              ? "It plays once mounted and stops before unmounting."
              : "It imports the stylesheet that plays it."
          }`,
        ),
        file(
          `src/main.${ext}`,
          ext,
          [
            `import { createApp } from "vue";`,
            `import ${name} from "./${name}.vue";`,
            `import "./index.css";`,
            ``,
            `createApp(${name}).mount("#app");`,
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
                    jsx: "preserve",
                    strict: true,
                    noEmit: true,
                    isolatedModules: true,
                    skipLibCheck: true,
                    types: ["vite/client"],
                  },
                  include: ["src/**/*.ts", "src/**/*.vue", "vite.config.ts"],
                }),
                "TypeScript settings, strict. vue-tsc checks the components too.",
              ),
            ]
          : []),
      ],
    };
  },

  manifest: ({ styling, engine, ts }) => ({
    scripts: {
      ...viteScripts(false),
      ...(ts && { build: "vue-tsc --noEmit && vite build" }),
    },
    dependencies: [...engine.packages("mount"), "vue"],
    devDependencies: [
      "vite",
      "@vitejs/plugin-vue",
      ...styling.packages,
      ...(ts ? (["typescript", "vue-tsc"] as const) : []),
    ],
    versions: { typescript: TYPESCRIPT_6 },
  }),

  usage: (project) => {
    const name = componentName(project.project.name);
    return [
      "```vue",
      `<script setup>`,
      `import ${name} from "./${name}.vue";`,
      `</script>`,
      ``,
      `<template>`,
      `  <${name} />`,
      `</template>`,
      "```",
    ];
  },
};
