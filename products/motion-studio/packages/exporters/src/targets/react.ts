import { behaviorSource, controls, declaration } from "../behavior";
import { componentName } from "../naming";
import {
  ANIMATION_CSS_NOTE,
  file,
  htmlPage,
  pageCss,
  viteConfig,
  viteScripts,
  viteTsconfig,
  type VitePlugin,
} from "./shared";
import type { FrameworkAdapter } from "./types";

const REACT_PLUGIN: VitePlugin = {
  name: "React",
  import: `import react from "@vitejs/plugin-react";`,
  call: "react()",
};

/**
 * React (ADR 0004, 0007): a function component named after the project, which plays on mount and
 * cleans up on unmount, in a small Vite app that renders it.
 */
export const react: FrameworkAdapter = {
  id: "react",
  label: "a React component",
  runtime: "react",
  stylings: ["css", "tailwind", "modules"],

  layout(project, target) {
    const hasControls = controls(project).length > 0;
    const { styling, engine, ts } = target;
    const name = componentName(project.project.name);
    const ext = ts ? "tsx" : "jsx";
    const config = viteConfig(target, REACT_PLUGIN)!;
    // CSS Modules: the stylesheet is a module, and each class is bound from it.
    const modules = !styling.utilities && styling.modules;
    const stylesheet = styling.utilities
      ? null
      : modules
        ? `src/${name}.module.css`
        : `src/${name}.css`;
    const classes = styling.classes(project, engine.startingState);
    // CSS keyframes: the animation's own stylesheet, beside the component.
    const animationCss = engine.stylesheet(project);
    const component = engine.component(project, {
      animation: animationCss ? `import "./${name}.animation.css";` : null,
      classes: modules
        ? { ...classes, attribute: (names) => `className={styles[${JSON.stringify(names)}]}` }
        : classes,
      stylesheet: stylesheet
        ? modules
          ? `import styles from "./${name}.module.css";`
          : `import "./${name}.css";`
        : null,
      ts,
    });
    return {
      main: `src/${name}.${ext}`,
      buildFree: false,
      copy: [
        ...(hasControls ? ["src/behavior.js", "src/behavior.d.ts"] : []),
        `src/${name}.${ext}`,
        ...(stylesheet ? [stylesheet] : []),
        ...(animationCss ? [`src/${name}.animation.css`] : []),
      ],
      files: [
        ...(hasControls
          ? [
              file(
                "src/behavior.js",
                "js",
                behaviorSource(project),
                "Native control interactions.",
              ),
              file("src/behavior.d.ts", "ts", declaration, "Controller types."),
            ]
          : []),
        file(
          `src/${name}.${ext}`,
          ext,
          component,
          `${styling.utilities ? `The component, styled with ${styling.notes.markup}.` : "The component."} ${
            engine.script(project)
              ? "It plays on mount and cleans up on unmount."
              : "It imports the stylesheet that plays it."
          }`,
        ),
        ...(styling.utilities || !stylesheet
          ? []
          : [
              file(
                stylesheet,
                "css",
                styling.stylesheet(project, engine.startingState),
                `${modules ? "The component's CSS module: one class per element, local to the component." : "The component's styles, one class per element."}${engine.startingState ? " It also holds each element's first keyframe." : ""}`,
              ),
            ]),
        ...(animationCss
          ? [file(`src/${name}.animation.css`, "css", animationCss, ANIMATION_CSS_NOTE)]
          : []),
        file(
          `src/main.${ext}`,
          ext,
          [
            `import { StrictMode } from "react";`,
            `import { createRoot } from "react-dom/client";`,
            `import ${name} from "./${name}";`,
            `import "./index.css";`,
            ``,
            `createRoot(document.getElementById("root")${ts ? "!" : ""}).render(`,
            `  <StrictMode>`,
            `    <${name} />`,
            `  </StrictMode>,`,
            `);`,
            ``,
          ].join("\n"),
          "Renders the component into the page.",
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
            [`<div id="root"></div>`, `<script type="module" src="/src/main.${ext}"></script>`],
          ),
          "The page the app mounts into.",
        ),
        config,
        ...(ts ? [viteTsconfig(true, true)] : []),
      ],
    };
  },

  manifest: ({ styling, engine, ts }) => ({
    scripts: viteScripts(ts),
    dependencies: [...engine.packages("react"), "react", "react-dom"],
    devDependencies: [
      "vite",
      "@vitejs/plugin-react",
      ...styling.packages,
      ...(ts ? (["typescript", "@types/react", "@types/react-dom"] as const) : []),
    ],
  }),

  usage: (project) => {
    const name = componentName(project.project.name);
    return [
      "```jsx",
      `import ${name} from "./${name}";`,
      ``,
      `export default function Page() {`,
      `  return <${name} />;`,
      `}`,
      "```",
    ];
  },
};
