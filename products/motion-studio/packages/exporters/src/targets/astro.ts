import { stageMarkup } from "../markup";
import { componentName, escapeHtml, slug } from "../naming";
import { ANIMATION_CSS_NOTE, file, indented, json, pageCss, TRIGGER_SCRIPT_NOTE } from "./shared";
import type { FrameworkAdapter } from "./types";

/**
 * Astro (ADR 0007): a component with the markup, its scoped styles and a script that loads the
 * animation module, and a page that shows it.
 */
export const astro: FrameworkAdapter = {
  id: "astro",
  label: "an Astro component",
  runtime: "module",
  stylings: ["css", "tailwind"],

  layout(project, { styling, engine, ts, options }) {
    const name = componentName(project.project.name);
    const script = `src/scripts/${slug(project.project.name)}.${options.language}`;
    const classes = styling.classes(project, engine.startingState);
    const style = styling.utilities
      ? []
      : [``, `<style>`, ...indented(styling.stylesheet(project, engine.startingState)), `</style>`];
    const plugin = styling.plugin;
    // CSS keyframes play from a stylesheet the component imports, and need a script only for
    // triggered timelines.
    const animationCss = engine.stylesheet(project);
    const hasScript = engine.script(project);
    const css = `src/components/${name}.animation.css`;
    return {
      main: hasScript ? script : css,
      buildFree: false,
      copy: [
        `src/components/${name}.astro`,
        ...(animationCss ? [css] : []),
        ...(hasScript ? [script] : []),
      ],
      files: [
        ...(hasScript
          ? [
              file(
                script,
                options.language,
                engine.module(project, ts),
                animationCss
                  ? `${TRIGGER_SCRIPT_NOTE} The component loads it; it exports \`destroy()\`.`
                  : "The animation, an ES module the component loads. It exports `timeline` and `destroy()`.",
              ),
            ]
          : []),
        ...(animationCss ? [file(css, "css", animationCss, ANIMATION_CSS_NOTE)] : []),
        file(
          `src/components/${name}.astro`,
          "astro",
          [
            ...(animationCss ? [`---`, `import "./${name}.animation.css";`, `---`, ``] : []),
            ...stageMarkup(project, "html", classes, { tag: "section" }),
            ...(hasScript
              ? [
                  ``,
                  `<script>`,
                  `  import "../scripts/${slug(project.project.name)}";`,
                  `</script>`,
                ]
              : []),
            ...style,
            ``,
          ].join("\n"),
          `The component: the markup, ${styling.utilities ? `styled with ${styling.notes.markup},` : "its scoped styles"} and ${
            hasScript ? "the script that plays it" : "the stylesheet that plays it"
          }${animationCss && hasScript ? ", with the stylesheet it plays from" : ""}.`,
        ),
        file(
          "src/pages/index.astro",
          "astro",
          [
            `---`,
            `import ${name} from "../components/${name}.astro";`,
            ...(styling.utilities ? [`import "../styles/global.css";`] : []),
            `---`,
            ``,
            `<html lang="en">`,
            `  <head>`,
            `    <meta charset="utf-8" />`,
            `    <meta name="viewport" content="width=device-width, initial-scale=1" />`,
            `    <title>${escapeHtml(project.project.name)}</title>`,
            `  </head>`,
            `  <body>`,
            `    <${name} />`,
            `  </body>`,
            `</html>`,
            ...(styling.utilities
              ? []
              : [``, `<style is:global>`, ...indented(pageCss(project)), `</style>`]),
            ``,
          ].join("\n"),
          "The page, which renders the component.",
        ),
        ...(styling.utilities
          ? [file("src/styles/global.css", "css", styling.entry(project), styling.notes.entry)]
          : []),
        file(
          `astro.config.${ts ? "ts" : "mjs"}`,
          ts ? "ts" : "js",
          [
            ...(plugin ? [plugin.import] : []),
            `import { defineConfig } from "astro/config";`,
            ``,
            plugin
              ? `export default defineConfig({\n  vite: { plugins: [${plugin.call}] },\n});`
              : `export default defineConfig({});`,
            ``,
          ].join("\n"),
          plugin ? `Astro, with ${plugin.name}.` : "Astro's settings (the defaults).",
        ),
        ...(ts
          ? [
              file(
                "tsconfig.json",
                "json",
                json({
                  extends: "astro/tsconfigs/strict",
                  include: [".astro/types.d.ts", "**/*"],
                  exclude: ["dist"],
                }),
                "TypeScript settings: Astro's strict preset.",
              ),
            ]
          : []),
      ],
    };
  },

  manifest: ({ styling, engine, ts }) => ({
    scripts: {
      dev: "astro dev",
      build: ts ? "tsc --noEmit && astro build" : "astro build",
      preview: "astro preview",
    },
    // Astro builds with its own Vite, so a styling's plugin is a dependency here.
    dependencies: [...engine.packages("module"), "astro", ...styling.packages],
    devDependencies: ts ? ["typescript"] : [],
  }),

  usage: (project) => {
    const name = componentName(project.project.name);
    return [
      "```astro",
      `---`,
      `import ${name} from "../components/${name}.astro";`,
      `---`,
      ``,
      `<${name} />`,
      "```",
    ];
  },
};
