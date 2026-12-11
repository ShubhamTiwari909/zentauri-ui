import { loadProject, type Project } from "@motion-studio/core";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";
import { unzipSync, strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";
import {
  componentName,
  EXPORT_TARGETS,
  exportProject,
  formatBundle,
  targetId,
  zipBundle,
  type ExportBundle,
  type ExportOptions,
} from "./index";

function load(id: keyof typeof SAMPLE_PROJECTS = "hero-entrance"): Project {
  const result = loadProject(SAMPLE_PROJECTS[id]);
  if (!result.ok) throw result.error;
  return result.project;
}

const target = (options: Partial<ExportOptions>): ExportOptions => ({
  framework: "vanilla",
  styling: "css",
  engine: "gsap",
  language: "js",
  ...options,
});

/** A file's contents by path. */
const read = (bundle: ExportBundle, path: string) => {
  const file = bundle.files.find((candidate) => candidate.path === path);
  if (!file) throw new Error(`${path} not in ${bundle.files.map((f) => f.path).join(", ")}`);
  return file.contents;
};

const main = (bundle: ExportBundle) => read(bundle, bundle.main);

describe("project strings in generated templates", () => {
  it("keeps braces in Astro names, titles and text literal", async () => {
    const project = load();
    project.project.name = "Label {42}";
    const layer = project.elements.find((element) => element.type === "text")!;
    layer.content = "Value {42} & more";

    const bundle = await formatBundle(exportProject(project, target({ framework: "astro" })));
    const page = read(bundle, "src/pages/index.astro");
    const component = read(bundle, "src/components/Label42.astro");
    for (const contents of [page, component]) {
      expect(contents).not.toContain("{42}");
      expect(contents).toMatch(/(?:&#123;|&#x7b;)42(?:&#125;|&#x7d;)/i);
    }
  });

  it("keeps quotes and ampersands in React image attributes", async () => {
    const project = load("product-card");
    project.project.name = 'Rock & "Roll"';
    const image = project.elements.find((element) => element.type === "image")!;
    image.alt = 'Rock & "Roll"';
    const bundle = await formatBundle(exportProject(project, target({ framework: "react" })));
    const component = read(bundle, "src/RockRoll.jsx");
    expect(component).toMatch(/aria-label=\{['"]Rock & /);
    expect(component).toMatch(/alt=\{['"]Rock & /);
  });
});

describe("every export target", () => {
  it("covers each framework's stylings × 4 engines × 2 languages: 96 targets", () => {
    // Vanilla, Astro and Svelte with CSS or Tailwind; React and Vue with CSS Modules too;
    // GSAP, Motion, the Web Animations API or CSS keyframes.
    expect(EXPORT_TARGETS).toHaveLength(96);
    expect(new Set(EXPORT_TARGETS.map(targetId)).size).toBe(96);
  });

  for (const options of EXPORT_TARGETS) {
    describe(targetId(options), () => {
      it("matches its snapshot once formatted, for every sample project", async () => {
        for (const id of Object.keys(SAMPLE_PROJECTS) as (keyof typeof SAMPLE_PROJECTS)[]) {
          const bundle = await formatBundle(exportProject(load(id), options));
          for (const file of bundle.files) {
            await expect(file.contents).toMatchFileSnapshot(
              `./__snapshots__/${id}/${targetId(options)}/${file.path}`,
            );
          }
        }
      });

      it("exports every feature tour sample cleanly: no issues, and code Prettier can parse", async () => {
        // The tour is tested more lightly than the samples above: no snapshots (see fixtures).
        for (const [id, input] of Object.entries(TOUR_PROJECTS)) {
          const loaded = loadProject(input);
          if (!loaded.ok) throw loaded.error;
          const bundle = exportProject(loaded.project, options);
          expect(bundle.issues, id).toEqual([]);
          await formatBundle(bundle);
        }
      });

      it("is stable under Prettier: formatting twice changes nothing", async () => {
        const once = await formatBundle(exportProject(load(), options));
        const twice = await formatBundle(once);
        expect(twice.files).toEqual(once.files);
      });

      it("reports no compatibility issues for the samples", () => {
        expect(exportProject(load(), options).issues).toEqual([]);
      });

      it("imports only its engine, React for React exports, and its own files", () => {
        const bundle = exportProject(load(), options);
        const imports = [...main(bundle).matchAll(/^import .* from "([^"]+)";$/gm)].map(
          (match) => match[1],
        );
        const allowed = {
          gsap: ["gsap", "gsap/CustomEase", "@gsap/react", "react"],
          motion: ["motion", "motion/react", "react"],
          waapi: ["react"],
          keyframes: ["react"],
        }[options.engine];
        for (const specifier of imports)
          if (!specifier!.startsWith("./")) expect(allowed).toContain(specifier);
      });

      it("has a package.json whose packages are pinned and a README listing every file", () => {
        const bundle = exportProject(load(), options);
        const pkg = JSON.parse(read(bundle, "package.json"));
        expect(pkg.name).toBe(bundle.name);
        expect(pkg.scripts.dev).toBeTruthy();
        const all = { ...pkg.dependencies, ...pkg.devDependencies };
        if (all.gsap) expect(all.gsap).toBe("3.15.1");
        if (all.motion) expect(all.motion).toBe("15.0.1");
        // A CSS keyframes page with only a load animation has no TypeScript to check.
        const typed = bundle.files.some((f) => f.path === "tsconfig.json");
        if (options.language === "ts") expect(Boolean(all.typescript)).toBe(typed);
        if (options.language === "ts" && options.engine !== "keyframes") expect(typed).toBe(true);
        if (options.styling === "tailwind") expect(all.tailwindcss).toBeTruthy();
        const readme = read(bundle, "README.md");
        for (const file of bundle.files.filter((f) => f.path !== "README.md"))
          expect(readme).toContain(`\`${file.path}\``);
      });
    });
  }
});

describe("hidden layers (schema v7)", () => {
  it("are left out of every target, with their tracks and the timelines they trigger", () => {
    const project = load("pricing-card");
    const hidden: Project = {
      ...project,
      elements: project.elements.map((element) =>
        element.id === "button" || element.id === "features"
          ? { ...element, hidden: true as const }
          : element,
      ),
    };
    for (const options of EXPORT_TARGETS) {
      const bundle = exportProject(hidden, options);
      const code = bundle.files.map((file) => file.contents).join("\n");
      for (const id of ["button", "features", "feature-projects"])
        expect(code, `${targetId(options)}: ${id}`).not.toMatch(new RegExp(`"${id}"`));
      expect(bundle.leftOut.layers).toEqual(
        expect.arrayContaining(["Features", hidden.elements.find((e) => e.id === "button")!.name]),
      );
      expect(bundle.leftOut.timelines).toHaveLength(1);
    }
    expect(exportProject(project).leftOut).toEqual({ layers: [], timelines: [] });
  });
});

describe("class names", () => {
  it("carry the project's name, so two exports on one page share no CSS rule", () => {
    const selectors = (id: keyof typeof SAMPLE_PROJECTS) =>
      new Set(
        [
          ...read(exportProject(load(id), target({})), "styles.css").matchAll(/^(\.[^ {]+) \{/gm),
        ].map((match) => match[1]),
      );
    const ids = Object.keys(SAMPLE_PROJECTS) as (keyof typeof SAMPLE_PROJECTS)[];
    const all = ids.map(selectors);
    all.forEach((own, i) =>
      all.slice(i + 1).forEach((other) => expect([...own].filter((s) => other.has(s))).toEqual([])),
    );
    expect(selectors("shape-shift")).toEqual(
      new Set([
        ".ms-shape-shift--pin",
        ".ms-shape-shift",
        ...load("shape-shift").elements.map((element) => `.ms-shape-shift__${element.id}`),
      ]),
    );
  });
});

describe("READMEs", () => {
  const readme = (id: keyof typeof SAMPLE_PROJECTS, options: Partial<ExportOptions> = {}) =>
    read(exportProject(load(id), target(options)), "README.md");

  it("say a load-only animation plays once on load", () => {
    const text = readme("hero-entrance");
    expect(text).toContain("It plays once on load.");
    expect(text).not.toContain("## What plays");
  });

  it("list every timeline of an interactive animation, and when it plays", () => {
    const text = readme("pricing-card", { engine: "motion" });
    expect(text).not.toContain("It plays once on load.");
    expect(text).toContain("`destroy()` stops every timeline, removes its listeners");
    expect(text).toContain("- **Intro** plays once on load.");
    expect(text).toContain(
      "- **Lift** plays while the pointer is over Plan card, and reverses when it leaves.",
    );
    expect(text).toContain("- **Choose** plays when Choose plan is clicked, and back on the next");
    expect(text).toContain("interactions jump to their end or start");
  });

  it("describe scroll, in-view and pinned timelines in the trigger row's terms", () => {
    const scroll = readme("scroll-story", { framework: "react" });
    expect(scroll).toContain(
      "**Chart** follows the page's scroll: it starts when the top of Chart line reaches the bottom of the window, and ends when its middle reaches the middle of the window.",
    );
    expect(scroll).toContain("**Badge** plays while Badge label is in view (less 15%");
    expect(scroll).toContain("a window's height of room above and below");
    expect(scroll).toContain("On unmount, `useGSAP` reverts every style it set");
    expect(readme("shape-shift")).toContain(
      "**Story** pins the animation to the top of the window for 2 windows of scroll",
    );
  });
});

describe("file layouts", () => {
  const paths = (options: Partial<ExportOptions>) =>
    exportProject(load(), target(options)).files.map((file) => file.path);

  it("Vanilla with plain CSS and JavaScript is a static site with nothing to build", () => {
    expect(paths({})).toEqual([
      "animation.js",
      "index.html",
      "styles.css",
      "package.json",
      "README.md",
    ]);
    expect(exportProject(load(), target({})).install).toEqual([]);
  });

  it("Vanilla with TypeScript or Tailwind is a Vite project", () => {
    expect(paths({ language: "ts", styling: "tailwind" })).toEqual([
      "src/animation.ts",
      "index.html",
      "src/styles.css",
      "vite.config.ts",
      "tsconfig.json",
      "package.json",
      "README.md",
    ]);
  });

  it("React is a Vite app around a component named after the project", () => {
    const bundle = exportProject(load(), target({ framework: "react", engine: "motion" }));
    expect(bundle.files.map((file) => file.path)).toEqual([
      "src/HeroEntrance.jsx",
      "src/HeroEntrance.css",
      "src/main.jsx",
      "src/index.css",
      "index.html",
      "vite.config.js",
      "package.json",
      "README.md",
    ]);
    expect(bundle.main).toBe("src/HeroEntrance.jsx");
    expect(bundle.install).toEqual(["motion@15.0.1"]);
    expect(bundle.name).toBe("hero-entrance-react-css-motion-js");
  });

  it("Astro is a page, a component and the animation module it loads", () => {
    expect(paths({ framework: "astro", styling: "tailwind", language: "ts" })).toEqual([
      "src/scripts/hero-entrance.ts",
      "src/components/HeroEntrance.astro",
      "src/pages/index.astro",
      "src/styles/global.css",
      "astro.config.ts",
      "tsconfig.json",
      "package.json",
      "README.md",
    ]);
  });

  it("names components in PascalCase and never starts with a digit", () => {
    expect(componentName("Hero entrance")).toBe("HeroEntrance");
    expect(componentName("3d card flip!")).toBe("Animation3dCardFlip");
    expect(componentName("***")).toBe("Animation");
  });
});

describe("TypeScript", () => {
  it("types the element lookup and the GSAP timeline", () => {
    const js = main(exportProject(load(), target({ language: "ts" })));
    expect(js).toContain("document.querySelector<HTMLElement>");
    expect(js).toContain("export let timeline!: gsap.core.Timeline;");
  });

  it("types React refs and the Motion colour mixer", () => {
    const gsap = main(exportProject(load(), target({ framework: "react", language: "ts" })));
    expect(gsap).toContain("useRef<HTMLElement>(null)");
    const motion = main(
      exportProject(load(), target({ framework: "react", engine: "motion", language: "ts" })),
    );
    expect(motion).toContain("function mixSrgb(from: string, to: string)");
  });
});

describe("Tailwind", () => {
  it("writes the same styles as utility classes and arbitrary values", () => {
    const html = read(exportProject(load(), target({ styling: "tailwind" })), "index.html");
    expect(html).toContain(
      'class="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"',
    );
    expect(html).toMatch(/class="absolute [^"]*rounded-\[50%\][^"]*" data-ms-id="orb"/);
    expect(html).toMatch(
      /class="[^"]*font-extrabold[^"]*whitespace-pre-wrap[^"]*" data-ms-id="headline"/,
    );
  });

  it("folds Motion's starting state into the classes", () => {
    const html = read(
      exportProject(load(), target({ styling: "tailwind", engine: "motion" })),
      "index.html",
    );
    expect(html).toMatch(
      /class="[^"]*opacity-0[^"]*\[transform:translate\(0,48px\)\][^"]*" data-ms-id="headline"/,
    );
  });
});

describe("ZIP", () => {
  it("holds every file inside one folder named after the bundle", async () => {
    const bundle = await formatBundle(exportProject(load(), target({ framework: "react" })));
    const files = unzipSync(zipBundle(bundle));
    expect(Object.keys(files).sort()).toEqual(
      bundle.files.map((file) => `${bundle.name}/${file.path}`).sort(),
    );
    expect(strFromU8(files[`${bundle.name}/package.json`]!)).toBe(read(bundle, "package.json"));
  });

  it("is the same bytes every time", () => {
    const bundle = exportProject(load(), target({}));
    expect(zipBundle(bundle)).toEqual(zipBundle(bundle));
  });
});

describe("markup", () => {
  it("escapes text in HTML and JSX", () => {
    const project = load();
    const headline = project.elements.find((element) => element.id === "headline");
    if (headline?.type !== "text") throw new Error("fixture changed");
    headline.content = `Fish & <chips> {now}`;
    expect(read(exportProject(project, target({})), "index.html")).toContain(
      "Fish &amp; &lt;chips&gt; {now}",
    );
    expect(main(exportProject(project, target({ framework: "react" })))).toContain(
      '{"Fish & <chips> {now}"}',
    );
  });

  it("hides decorative shapes from assistive technology and keeps text readable", () => {
    const html = read(exportProject(load(), target({})), "index.html");
    expect(html).toMatch(
      /<div class="ms-hero-entrance__orb" data-ms-id="orb" aria-hidden="true"><\/div>/,
    );
    expect(html).toContain(
      `<p class="ms-hero-entrance__headline" data-ms-id="headline">Explore the world</p>`,
    );
  });

  it("Motion exports start each element at its first keyframe in CSS", () => {
    const css = read(exportProject(load(), target({ engine: "motion" })), "styles.css");
    expect(css).toContain("Starting state");
    expect(css).toMatch(
      /\.ms-hero-entrance__headline \{\n {2}opacity: 0;\n {2}--ms-blur: 12;\n {2}transform: translate\(0, 48px\);\n\}/,
    );
  });

  it("Motion exports include the sRGB colour mixer only when a colour animates", () => {
    const project = load();
    expect(main(exportProject(project, target({ engine: "motion" })))).toContain(
      "function mixSrgb",
    );
    for (const timeline of project.timelines) {
      timeline.tracks = timeline.tracks.filter((track) => track.property !== "backgroundColor");
    }
    expect(main(exportProject(project, target({ engine: "motion" })))).not.toContain("mixSrgb");
  });
});

describe("markers", () => {
  const withMarkers = () => {
    const project = load();
    project.timelines[0]!.markers = [
      { id: "reveal", t: 250, label: "Headline in" },
      { id: "button", t: 1100, label: 'Button "pop"' },
    ];
    return project;
  };

  it("become GSAP labels so code can seek or play to them", () => {
    const js = main(exportProject(withMarkers(), target({})));
    expect(js).toContain('timeline.addLabel("Headline in", 0.25);');
    expect(js).toContain('timeline.addLabel("Button \\"pop\\"", 1.1);');
  });

  it("become Motion sequence labels", () => {
    const js = main(exportProject(withMarkers(), target({ engine: "motion" })));
    expect(js).toContain('{ name: "Headline in", at: 0.25 }, // Marker');
  });

  it("leave exports untouched when a project has none", () => {
    expect(main(exportProject(load(), target({})))).not.toContain("addLabel");
  });
});

describe("schema v3: groups, rotation and the style batch", () => {
  const v3 = (): Project => {
    const result = loadProject({
      schemaVersion: 3,
      project: { name: "Card group", width: 800, height: 600 },
      elements: [
        {
          id: "card",
          name: "Card",
          type: "group",
          frame: { x: 100, y: 80, width: 300, height: 200, rotation: -6 },
        },
        {
          id: "panel",
          name: "Panel",
          type: "rect",
          parentId: "card",
          frame: { x: 0, y: 0, width: 300, height: 200 },
          style: {
            backgroundColor: "#ffffff",
            gradient: {
              type: "radial",
              angle: 180,
              stops: [
                { color: "#ffeecc", at: 0 },
                { color: "#ffffff", at: 1 },
              ],
            },
            borderRadius: [24, 24, 8, 8],
            borderWidth: 1,
            borderColor: "#d0d4dc",
            shadows: [{ x: 0, y: 12, blur: 32, spread: -8, color: "#10131a33" }],
          },
        },
        {
          id: "title",
          name: "Title",
          type: "text",
          parentId: "card",
          content: "Two\nlines",
          frame: { x: 24, y: 24, width: 252, height: 80 },
          style: {
            fontFamily: "geometric",
            fontSize: 28,
            letterSpacing: 0.02,
            lineHeight: 1.25,
            textAlign: "center",
          },
        },
      ],
      timelines: [
        {
          id: "main",
          name: "Main",
          trigger: { type: "load" },
          markers: [],
          tracks: [
            {
              id: "card-y",
              target: "card",
              property: "y",
              keyframes: [
                { t: 0, v: 40 },
                { t: 600, v: 0 },
              ],
            },
          ],
        },
      ],
    });
    if (!result.ok) throw result.error;
    return result.project;
  };

  it("nests a group's children inside it, in stacking order", () => {
    const html = read(exportProject(v3(), target({})), "index.html");
    expect(html).toMatch(
      /<div class="ms-card-group__card" data-ms-id="card">\s*<div class="ms-card-group__panel" data-ms-id="panel" aria-hidden="true"><\/div>\s*<p class="ms-card-group__title" data-ms-id="title">Two&#10;lines<\/p>\s*<\/div>/,
    );
    expect(main(exportProject(v3(), target({ framework: "react" })))).toContain(
      '<div className="ms-card-group__card" data-ms-id="card">',
    );
  });

  it("keeps line breaks in text, which formatters would fold into spaces", async () => {
    const html = read(await formatBundle(exportProject(v3(), target({}))), "index.html");
    expect(html).toContain("Two&#10;lines");
    const jsx = main(await formatBundle(exportProject(v3(), target({ framework: "react" }))));
    expect(jsx).toContain('{"Two\\nlines"}');
  });

  it("keeps runs of spaces too", () => {
    const project = v3();
    const title = project.elements.find((element) => element.id === "title");
    if (title?.type !== "text") throw new Error("fixture changed");
    title.content = "  a  b ";
    expect(read(exportProject(project, target({})), "index.html")).toContain(
      ">&#32;&#32;a &#32;b&#32;</p>",
    );
    expect(main(exportProject(project, target({ framework: "react" })))).toContain('{"  a  b "}');
  });

  it("writes gradients, per-corner radius, borders, shadows and typography to CSS", () => {
    const css = read(exportProject(v3(), target({})), "styles.css");
    expect(css).toContain("background-image: radial-gradient(circle, #ffeecc 0%, #ffffff 100%);");
    expect(css).toContain("border-radius: 24px 24px 8px 8px;");
    expect(css).toContain("border: 1px solid #d0d4dc;");
    expect(css).toContain("box-shadow: 0 12px 32px -8px #10131a33;");
    expect(css).toContain("letter-spacing: 0.02em;");
    expect(css).toContain("text-align: center;");
    expect(css).toContain("font-family: Avenir");
  });

  it("writes the same styles as Tailwind classes", () => {
    const html = read(exportProject(v3(), target({ styling: "tailwind" })), "index.html");
    expect(html).toContain("bg-[radial-gradient(circle,#ffeecc_0%,#ffffff_100%)]");
    expect(html).toContain("rounded-[24px_24px_8px_8px]");
    expect(html).toContain("border-[1px] border-solid border-[#d0d4dc]");
    expect(html).toContain("shadow-[0_12px_32px_-8px_#10131a33]");
    expect(html).toContain("tracking-[0.02em] text-center");
    expect(html).toContain(
      "[font-family:Avenir,Montserrat,Corbel,'URW_Gothic',source-sans-pro,sans-serif]",
    );
  });

  it("hands static rotation to the engine, so it composes with animated transforms", () => {
    expect(main(exportProject(v3(), target({})))).toContain(
      'gsap.set(el("card"), { y: 40, rotation: -6 });',
    );
    const motion = exportProject(v3(), target({ engine: "motion" }));
    expect(main(motion)).toContain("{ rotate: [-6, -6] }");
    expect(read(motion, "styles.css")).toMatch(
      /\.ms-card-group__card \{\n {2}transform: translate\(0, 40px\) rotate\(-6deg\);\n\}/,
    );
  });
});
