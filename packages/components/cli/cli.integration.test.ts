import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadRegistry, searchEntries } from "./index.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(__dirname, "..");
const cliEntry = join(packageRoot, "cli", "index.mjs");

function runCli(cwd: string, args: string[]): string {
  return execFileSync(process.execPath, [cliEntry, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
}

function runCliError(cwd: string, args: string[]): string {
  try {
    runCli(cwd, args);
    throw new Error("Expected CLI command to fail");
  } catch (error) {
    if (error && typeof error === "object" && "stderr" in error) {
      return Buffer.isBuffer(error.stderr)
        ? error.stderr.toString("utf8")
        : String(error.stderr);
    }
    throw error;
  }
}

describe("zentauri-ui CLI", () => {
  it("finds and vendors Tool Run Card for agent run inspection", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-tool-run-"));
    try {
      const { results } = JSON.parse(
        runCli(dir, ["search", "build an agent run inspector", "--json"]),
      );
      expect(results[0]).toMatchObject({
        name: "tool-run-card",
        packageImport: "@zentauri-ui/zentauri-components/ui/tool-run-card",
        componentDependencies: expect.arrayContaining([
          "buttons",
          "json-viewer",
        ]),
        example: expect.stringContaining("AgentRunInspector"),
      });
      const info = JSON.parse(runCli(dir, ["info", "tool-run-card", "--json"]));
      const appearance = info.props.subcomponents[0].props.find(
        (prop: { name: string }) => prop.name === "appearance",
      );
      expect(appearance.options).toHaveLength(26);

      runCli(dir, ["init"]);
      runCli(dir, ["add", "tool-run-card"]);
      const ui = join(dir, "src", "components", "ui");
      for (const name of ["tool-run-card", "buttons", "json-viewer"]) {
        expect(existsSync(join(ui, name, "index.ts"))).toBe(true);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("finds the Number Field quantity example and vendors the component", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-number-field-"));
    try {
      const { results } = JSON.parse(
        runCli(dir, [
          "search",
          "build a quantity stepper with bounds",
          "--json",
        ]),
      );
      expect(results[0]).toMatchObject({
        name: "number-field",
        packageImport: "@zentauri-ui/zentauri-components/ui/number-field",
        example: expect.stringContaining("max={12}"),
      });
      const info = JSON.parse(runCli(dir, ["info", "number-field", "--json"]));
      const props = info.props.subcomponents[0].props;
      expect(props).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: "min" }),
          expect.objectContaining({ name: "max" }),
          expect.objectContaining({ name: "step" }),
          expect.objectContaining({
            name: "appearance",
            options: expect.arrayContaining([
              "default",
              "teal",
              "gradient-purple",
            ]),
          }),
        ]),
      );
      expect(
        props.find((prop: { name: string }) => prop.name === "appearance")
          .options,
      ).toHaveLength(26);

      runCli(dir, ["init"]);
      runCli(dir, ["add", "number-field"]);
      const ui = join(dir, "src", "components", "ui");
      expect(existsSync(join(ui, "number-field", "index.ts"))).toBe(true);
      expect(
        existsSync(
          join(dir, "src", "hooks", "useControllableState", "index.ts"),
        ),
      ).toBe(true);
      expect(
        existsSync(join(dirname(ui), "design-system", "number-field.ts")),
      ).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it(
    "previews, installs and preserves edited recipes and shared files",
    { timeout: 30000 },
    () => {
      const dir = mkdtempSync(join(tmpdir(), "recipe-"));
      try {
        const args = ["add", "recipe", "saved-views"];
        const output = join(dir, "src/components/recipes/saved-views.tsx");
        expect(runCli(dir, [...args, "--dry-run"])).toContain("react-icons");
        expect(existsSync(output)).toBe(false);
        expect(runCliError(dir, ["add", "recipe", "../invalid"])).toContain(
          "Usage",
        );
        runCli(dir, args);
        expect(readFileSync(output, "utf8")).toBe(
          readFileSync(
            join(packageRoot, "cli/recipes/saved-views.tsx"),
            "utf8",
          ),
        );
        expect(runCli(dir, args)).toContain("Keep");
        writeFileSync(output, "local edits");
        runCli(dir, ["init"]);
        expect(runCliError(dir, [...args, "--vendor"])).toContain(
          "local changes",
        );
        expect(readFileSync(output, "utf8")).toBe("local edits");
        expect(existsSync(join(dir, "src/components/ui"))).toBe(false);
        rmSync(output);
        const configPath = join(dir, "components.json");
        const cfg = JSON.parse(readFileSync(configPath, "utf8"));
        cfg.aliases.ui = "~/controls";
        cfg.aliases.hooks = "~/hooks";
        cfg.resolvedPaths.ui = "src/controls";
        cfg.resolvedPaths.recipes = "src/components/recipes";
        writeFileSync(configPath, JSON.stringify(cfg));
        runCli(dir, [...args, "--vendor"]);
        expect(readFileSync(output, "utf8")).toContain("~/controls/data-table");
        expect(readFileSync(output, "utf8")).toContain("~/hooks/useQueryState");
        const dependency = join(dir, "src/controls/buttons/index.ts");
        writeFileSync(dependency, "custom button");
        expect(runCliError(dir, [...args, "--vendor"])).toContain(
          "buttons/index.ts",
        );
        expect(readFileSync(dependency, "utf8")).toBe("custom button");
        for (const name of ["gallery-lightbox", "issue-triage"]) {
          expect(runCli(dir, ["add", "recipe", name, "--dry-run"])).toContain(
            name + ".tsx",
          );
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it("finds the Filter Bar recipe and returns the exact copyable source and dependencies", () => {
    const cwd = tmpdir();
    const source = readFileSync(
      join(packageRoot, "cli", "recipes", "filter-bar.tsx"),
      "utf8",
    );
    const { results } = JSON.parse(
      runCli(cwd, [
        "search",
        "filter orders by date range and multiple statuses",
        "--json",
      ]),
    );
    expect(results[0]).toMatchObject({
      name: "filter-bar",
      kind: "recipe",
      packageImport: null,
      docsPath: "/preview/recipes/filter-bar",
      componentDependencies: [
        "buttons",
        "combobox",
        "data-table",
        "date-picker",
      ],
      vendorDependenciesCommand: expect.stringContaining(
        "add buttons combobox data-table date-picker",
      ),
      example: source,
    });
    expect(
      JSON.parse(runCli(cwd, ["info", "FILTER-BAR", "--json"])),
    ).toMatchObject({
      kind: "recipe",
      example: source,
      props: null,
    });
  });

  it("finds Tag Input for pasted email tasks and vendors the public entry", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-tags-"));
    try {
      const { results } = JSON.parse(
        runCli(dir, [
          "search",
          "paste a list of email addresses for a bulk invite",
          "--json",
        ]),
      );
      expect(results[0]).toMatchObject({
        name: "tag-input",
        packageImport: "@zentauri-ui/zentauri-components/ui/tag-input",
        example: expect.stringContaining('inputMode="email"'),
      });
      const info = JSON.parse(runCli(dir, ["info", "tag-input", "--json"]));
      const appearance = info.props.subcomponents[0].props.find(
        (prop: { name: string }) => prop.name === "appearance",
      );
      expect(appearance.options).toHaveLength(26);

      runCli(dir, ["init"]);
      runCli(dir, ["add", "tag-input"]);
      const ui = join(dir, "src", "components", "ui");
      expect(existsSync(join(ui, "tag-input", "index.ts"))).toBe(true);
      expect(
        existsSync(
          join(dir, "src", "hooks", "useControllableState", "index.ts"),
        ),
      ).toBe(true);
      expect(
        existsSync(join(dirname(ui), "design-system", "tag-input.ts")),
      ).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("finds and vendors the Confirmation Dialog for async delete tasks", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-confirmation-"));
    try {
      const response = JSON.parse(
        runCli(dir, ["search", "confirm an async delete", "--json"]),
      );
      expect(response).toMatchObject({ schemaVersion: 1 });
      expect(response.results[0]).toMatchObject({
        name: "confirmation-dialog",
        packageImport:
          "@zentauri-ui/zentauri-components/ui/confirmation-dialog",
        componentDependencies: ["modal"],
        example: expect.stringContaining('method: "DELETE"'),
      });
      const info = JSON.parse(
        runCli(dir, ["info", "confirmation-dialog", "--json"]),
      );
      const appearance = info.props.subcomponents[0].props.find(
        (prop: { name: string }) => prop.name === "appearance",
      );
      expect(appearance.options).toHaveLength(26);

      runCli(dir, ["init"]);
      runCli(dir, ["add", "confirmation-dialog"]);
      const ui = join(dir, "src", "components", "ui");
      expect(existsSync(join(ui, "confirmation-dialog", "index.ts"))).toBe(
        true,
      );
      expect(existsSync(join(ui, "modal", "index.ts"))).toBe(true);
      expect(
        existsSync(join(dir, "src", "hooks", "useFocusManagement", "index.ts")),
      ).toBe(true);
      expect(
        existsSync(
          join(dirname(ui), "design-system", "confirmation-dialog.ts"),
        ),
      ).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("ranks task matches and returns real usage examples in JSON", () => {
    const cwd = tmpdir();
    for (const [query, name, code] of [
      ["build a responsive dashboard app shell", "sidebar", "<Sidebar"],
      ["filter reports by date range", "date-picker", 'mode="range"'],
      ["choose multiple statuses", "combobox", "<Combobox multiple>"],
      ["multiline notes", "inputs", 'as="textarea"'],
      ["searchable orders table", "data-table", "<DataTable"],
    ]) {
      const response = JSON.parse(runCli(cwd, ["search", query, "--json"]));
      expect(response).toMatchObject({
        schemaVersion: 1,
        query,
      });
      expect(response.results[0]).toMatchObject({
        name,
        example: expect.stringContaining(code),
      });
    }

    expect(
      JSON.parse(runCli(cwd, ["search", "no-match-zzzz", "--json"])).results,
    ).toEqual([]);
    expect(
      JSON.parse(runCli(cwd, ["info", "sidebar", "--json"])),
    ).toMatchObject({
      packageImport: "@zentauri-ui/zentauri-components/ui/sidebar",
      componentDependencies: ["drawer"],
      props: { slug: "sidebar" },
    });
  });

  it("finds every catalog entry by its name and returns a matching usage example", () => {
    const catalog = readFileSync(
      join(
        packageRoot,
        "../../apps/component-library/components/introduction/data.ts",
      ),
      "utf8",
    );
    const entries = Array.from(
      catalog.matchAll(
        /name:\s*"([^"]+)",[\s\S]*?href:\s*"\/preview\/components\/([^"]+)"/g,
      ),
      ([, title, slug]) => ({ title, slug }),
    );
    expect(entries.length).toBeGreaterThan(0);

    const registry = loadRegistry();
    for (const [query, expected] of Object.entries({
      switch: "toggle",
      "data grid": "data-table",
      "layout grid": "grid",
      breadcrumbs: "breadcrumb",
      autocomplete: "combobox",
      textarea: "inputs",
      "multi select": "combobox",
      "date range": "date-picker",
      sheet: "drawer",
    })) {
      expect(searchEntries(query, registry)[0]?.name, query).toBe(expected);
    }
    for (const { title, slug } of entries) {
      const results = searchEntries(title, registry);
      expect(results[0], title).toMatchObject({
        name: slug,
        kind: "component",
        description: expect.any(String),
        tasks: expect.arrayContaining([expect.any(String)]),
        example: expect.any(String),
      });
      expect(results[0]?.example, title).toContain(results[0]?.packageImport);
    }

    const cwd = tmpdir();
    const query = "gate an admin action";
    const { results } = JSON.parse(runCli(cwd, ["search", query, "--json"]));
    const info = JSON.parse(runCli(cwd, ["info", "permission", "--json"]));
    expect(info).toMatchObject({
      name: "permission",
      packageImport: "@zentauri-ui/zentauri-components/permission",
      addCommand: null,
      example: expect.stringContaining("<Can permission="),
      props: {
        slug: "permission",
        subcomponents: [
          {
            displayName: "Can",
            propsType: "CanProps",
            props: expect.arrayContaining([
              expect.objectContaining({ name: "permission", required: false }),
            ]),
          },
          { displayName: "Cannot", propsType: "CanProps" },
          {
            displayName: "PermissionBoundary",
            propsType: "PermissionBoundaryProps",
          },
          {
            displayName: "PermissionProvider",
            props: expect.arrayContaining([
              expect.objectContaining({ name: "children", required: true }),
              expect.objectContaining({
                name: "loadPermissions",
                required: false,
              }),
            ]),
          },
          {
            displayName: "Role",
            props: expect.arrayContaining([
              expect.objectContaining({ name: "name", required: true }),
            ]),
          },
          {
            displayName: "RouteGuard",
            props: expect.arrayContaining([
              expect.objectContaining({ name: "redirectTo", required: false }),
            ]),
          },
        ],
      },
    });
    expect(info.props.subcomponents[1].props).toEqual(
      info.props.subcomponents[0].props,
    );
    expect(results[0]).toMatchObject({
      name: info.name,
      example: info.example,
    });
    expect(runCli(cwd, ["info", "permission"])).toContain(info.example);
  });

  it("vendors Sidebar with Drawer, hooks, and design tokens", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-sidebar-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "sidebar"]);
      expect(readFileSync(join(dir, "LICENSE.zentauri-ui"), "utf8")).toBe(
        readFileSync(join(packageRoot, "LICENSE"), "utf8"),
      );
      const uiRoot = join(dir, "src", "components", "ui");
      const sidebar = readFileSync(
        join(uiRoot, "sidebar", "sidebar-base.tsx"),
        "utf8",
      );
      expect(sidebar).toContain('from "@/components/ui/drawer"');
      expect(sidebar).toContain('from "@/hooks/useMediaQuery"');
      expect(existsSync(join(uiRoot, "drawer", "index.ts"))).toBe(true);
      expect(
        existsSync(join(dirname(uiRoot), "design-system", "sidebar.ts")),
      ).toBe(true);
      expect(
        existsSync(join(dir, "src", "hooks", "useFocusManagement", "index.ts")),
      ).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("vendors debounced callbacks with their lifecycle hook dependency", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-debounce-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "hook", "useDebouncedCallback"]);
      expect(readFileSync(join(dir, "LICENSE.zentauri-ui"), "utf8")).toBe(
        readFileSync(join(packageRoot, "LICENSE"), "utf8"),
      );
      const hookRoot = join(dir, "src", "hooks", "useDebouncedCallback");
      const source = readFileSync(
        join(hookRoot, "useDebouncedCallback.ts"),
        "utf8",
      );
      expect(existsSync(join(hookRoot, "index.ts"))).toBe(true);
      expect(
        existsSync(
          join(dir, "src", "hooks", "useIsomorphicLayoutEffect", "index.ts"),
        ),
      ).toBe(true);
      expect(source).toContain("@/hooks/useIsomorphicLayoutEffect");
      expect(source).not.toContain("@zentauri-ui/");
      expect(source).not.toContain("framer-motion");
      expect(
        readdirSync(hookRoot).some((file) => file.includes(".test.")),
      ).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("vendors Change Impact Explorer with graph helpers, virtualization, and token dependencies", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-impact-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "change-impact-explorer"]);
      const uiRoot = join(
        dir,
        "src",
        "components",
        "ui",
        "change-impact-explorer",
      );
      for (const file of [
        "index.ts",
        "change-impact-explorer-base.tsx",
        "impact-graph.ts",
        "types.ts",
        "variants.ts",
      ])
        expect(existsSync(join(uiRoot, file))).toBe(true);
      expect(
        existsSync(join(dir, "src", "hooks", "useVirtualList", "index.ts")),
      ).toBe(true);
      expect(
        existsSync(
          join(
            dir,
            "src",
            "components",
            "design-system",
            "change-impact-explorer.ts",
          ),
        ),
      ).toBe(true);
      expect(readdirSync(uiRoot).some((file) => file.includes(".test."))).toBe(
        false,
      );
      const source = readFileSync(
        join(uiRoot, "change-impact-explorer-base.tsx"),
        "utf8",
      );
      expect(source).toContain("@/hooks/useVirtualList");
      expect(source).not.toContain("@zentauri-ui/");
      expect(source).not.toContain("framer-motion");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("vendors Field with semantic helpers and its own token dependencies", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-field-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "field"]);
      const uiRoot = join(dir, "src", "components", "ui", "field");
      for (const file of [
        "index.ts",
        "field.tsx",
        "field-base.tsx",
        "types.ts",
        "variants.ts",
      ])
        expect(existsSync(join(uiRoot, file))).toBe(true);
      expect(readdirSync(uiRoot).some((file) => file.includes(".test."))).toBe(
        false,
      );
      expect(
        existsSync(join(dir, "src", "components", "design-system", "field.ts")),
      ).toBe(true);
      const source = readFileSync(join(uiRoot, "field-base.tsx"), "utf8");
      expect(source).toContain("useFieldControl");
      expect(source).not.toContain("@zentauri-ui/");
      expect(source).not.toContain("framer-motion");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("vendors Resizable Panels with its sizing helpers and compound context", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-resizable-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "resizable-panels"]);
      const uiRoot = join(dir, "src", "components", "ui", "resizable-panels");
      for (const file of [
        "index.ts",
        "resizable-panels-base.tsx",
        "resize-layout.ts",
        "resizable-context.ts",
        "types.ts",
        "variants.ts",
      ])
        expect(existsSync(join(uiRoot, file))).toBe(true);
      expect(readdirSync(uiRoot).some((file) => file.includes(".test."))).toBe(
        false,
      );
      expect(
        existsSync(
          join(
            dir,
            "src",
            "components",
            "design-system",
            "resizable-panels.ts",
          ),
        ),
      ).toBe(true);
      expect(
        readFileSync(join(uiRoot, "resizable-panels-base.tsx"), "utf8"),
      ).not.toContain("framer-motion");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("vendors Grid with its responsive helpers, context, and token dependencies", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-grid-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "grid"]);
      const uiRoot = join(dir, "src", "components", "ui", "grid");
      for (const file of [
        "index.ts",
        "grid-base.tsx",
        "grid-context.ts",
        "grid-layout.ts",
        "types.ts",
        "variants.ts",
      ]) {
        expect(existsSync(join(uiRoot, file))).toBe(true);
      }
      expect(readdirSync(uiRoot).some((file) => file.includes(".test."))).toBe(
        false,
      );
      expect(
        existsSync(join(dir, "src", "components", "design-system", "grid.ts")),
      ).toBe(true);
      const source = readFileSync(join(uiRoot, "grid-layout.ts"), "utf8");
      expect(source).toContain("design-system/grid");
      expect(source).not.toContain("@zentauri-ui/");
      expect(source).not.toContain("framer-motion");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("should init with framework-aware Tailwind source guidance", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-init-next-"));
    try {
      const packageJsonPath = join(dir, "package.json");
      execFileSync(
        process.execPath,
        [
          "-e",
          `require("node:fs").writeFileSync(${JSON.stringify(
            packageJsonPath,
          )}, JSON.stringify({ dependencies: { next: "16.0.0" } }))`,
        ],
        { cwd: dir },
      );
      const out = runCli(dir, ["init"]);
      expect(out).toContain("Detected framework: Next.js");
      expect(out).toContain('@source "./src/components/ui";');
      expect(out).toContain("pnpm add react react-dom");
      expect(existsSync(join(dir, "components.json"))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should detect Remix over Vite when both dependencies are present", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-init-remix-"));
    try {
      const packageJsonPath = join(dir, "package.json");
      execFileSync(
        process.execPath,
        [
          "-e",
          `require("node:fs").writeFileSync(${JSON.stringify(
            packageJsonPath,
          )}, JSON.stringify({ dependencies: { "@remix-run/react": "2.0.0" }, devDependencies: { vite: "5.0.0" } }))`,
        ],
        { cwd: dir },
      );
      const out = runCli(dir, ["init"]);
      expect(out).toContain("Detected framework: Remix");
      expect(out).toContain('@source "./app/components/ui";');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should list addable UI, chart, animation, and hook entries", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-list-"));
    try {
      const out = runCli(dir, ["list"]);
      expect(out).toContain("UI components");
      expect(out).toContain("buttons");
      expect(out).toContain("charts/line");
      expect(out).toContain("animations/fade-in");
      expect(out).toContain("Hooks");
      expect(out).toContain("useWindowSize");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should print component info with install and import commands", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-info-"));
    try {
      const out = runCli(dir, ["info", "button"]);
      expect(out).toContain("Name: buttons");
      expect(out).toContain("npx zentauri-ui add button");
      expect(out).toContain("@zentauri-ui/zentauri-components/ui/buttons");
      expect(out).toContain("--animated");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should not use a monorepo root config when add runs inside a package", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-monorepo-"));
    try {
      const appDir = join(dir, "apps/web");
      execFileSync(process.execPath, [
        "-e",
        `require("node:fs").mkdirSync(${JSON.stringify(appDir)}, { recursive: true })`,
      ]);
      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({ private: true, workspaces: ["apps/*"] }),
      );
      writeFileSync(join(appDir, "package.json"), JSON.stringify({}));

      runCli(dir, ["init"]);
      const stderr = runCliError(appDir, ["add", "button"]);

      expect(stderr).toContain("No components.json found");
      expect(
        existsSync(join(dir, "src/components/ui/buttons/button.tsx")),
      ).toBe(false);
      expect(
        existsSync(join(appDir, "src/components/ui/buttons/button.tsx")),
      ).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should add an animated component explicitly and report missing peers", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-add-animated-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "--animated", "button"]);
      expect(
        existsSync(join(dir, "src/components/ui/buttons/animated/index.ts")),
      ).toBe(true);
      expect(out).toContain("Including animated entry for buttons");
      expect(out).toContain("Missing peer dependencies in this project");
      expect(out).toContain("framer-motion");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should reject --animated for components without an animated entry", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-add-static-only-"));
    try {
      runCli(dir, ["init"]);
      const stderr = runCliError(dir, ["add", "--animated", "pagination"]);
      expect(stderr).toContain('Component "pagination" has no animated entry');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should init, add accordion, and rewrite internal imports", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-int-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "accordion"]);
      const indexPath = join(dir, "src/components/ui/accordion/index.ts");
      expect(existsSync(indexPath)).toBe(true);
      const base = readFileSync(
        join(dir, "src/components/ui/accordion/accordion-base.tsx"),
        "utf8",
      );
      expect(base).toContain('from "@/lib/utils"');
      expect(base).not.toContain("../../lib/utils");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should resolve button alias to buttons", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-alias-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "button"]);
      expect(
        existsSync(join(dir, "src/components/ui/buttons/button.tsx")),
      ).toBe(true);
      expect(
        existsSync(join(dir, "src/components/design-system/button.ts")),
      ).toBe(true);
      expect(
        existsSync(join(dir, "src/components/design-system/tokens.ts")),
      ).toBe(true);
      expect(
        readdirSync(join(dir, "src/components/design-system")).sort(),
      ).toEqual(["button.ts", "tokens.ts"]);
      const variants = readFileSync(
        join(dir, "src/components/ui/buttons/variants.ts"),
        "utf8",
      );
      expect(variants).toContain("../../design-system/button");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should add hook-only mode for useWindowSize", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-hook-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "hook", "useWindowSize"]);
      const hookFile = join(dir, "src/hooks/useWindowSize/useWindowSize.ts");
      expect(existsSync(hookFile)).toBe(true);
      const src = readFileSync(hookFile, "utf8");
      expect(src).toContain("useWindowSize");
      expect(src).toContain('"use client"');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should pull transitive hook deps for usePrefersReducedMotion", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-hook-trans-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "hook", "usePrefersReducedMotion"]);
      expect(
        existsSync(join(dir, "src/hooks/useMediaQuery/useMediaQuery.ts")),
      ).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should add a chart entry under charts/ and hint recharts", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-chart-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "charts/line"]);
      expect(
        existsSync(join(dir, "src/components/ui/charts/line/index.ts")),
      ).toBe(true);
      // chart-line alias resolves to charts/line as well
      expect(out).toContain("recharts");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should vendor Product 3D and hint both renderer peers", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-product-3d-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "product-3d"]);
      expect(
        existsSync(join(dir, "src/components/ui/product-3d/index.ts")),
      ).toBe(true);
      expect(out).toContain("@google/model-viewer");
      expect(out).toContain(
        "- three (peer dependency of @google/model-viewer)",
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should add an animation entry under animations/ and hint framer-motion", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-animation-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "animations/fade-in"]);
      expect(
        existsSync(join(dir, "src/components/animations/fade-in/index.ts")),
      ).toBe(true);
      expect(
        existsSync(join(dir, "src/components/animations/shared/index.ts")),
      ).toBe(true);
      expect(out).toContain("framer-motion");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should add multiple components in one run", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-multi-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "buttons", "card", "badge"]);
      expect(
        existsSync(join(dir, "src/components/ui/buttons/button.tsx")),
      ).toBe(true);
      expect(existsSync(join(dir, "src/components/ui/card/card.tsx"))).toBe(
        true,
      );
      expect(existsSync(join(dir, "src/components/ui/badge/badge.tsx"))).toBe(
        true,
      );
      expect(out).toContain("Adding buttons…");
      expect(out).toContain("Adding badge…");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should add data-table with vendored sibling UI dependencies", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-data-table-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "data-table"]);
      expect(
        existsSync(join(dir, "src/components/ui/data-table/data-table.tsx")),
      ).toBe(true);
      expect(
        existsSync(join(dir, "src/components/ui/buttons/button.tsx")),
      ).toBe(true);
      expect(
        existsSync(join(dir, "src/components/ui/checkbox/checkbox.tsx")),
      ).toBe(true);
      expect(existsSync(join(dir, "src/components/ui/inputs/input.tsx"))).toBe(
        true,
      );
      expect(
        existsSync(join(dir, "src/components/ui/pagination/pagination.tsx")),
      ).toBe(true);
      expect(existsSync(join(dir, "src/components/ui/table/table.tsx"))).toBe(
        true,
      );
      const base = readFileSync(
        join(dir, "src/components/ui/data-table/data-table-base.tsx"),
        "utf8",
      );
      expect(base).toContain('from "@/components/ui/buttons"');
      expect(base).not.toContain('from "../buttons"');
      expect(out).toContain("Adding data-table…");
      expect(out).toContain("Adding buttons…");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should print react-icons peer hint for components that use icons", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-peer-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "rating"]);
      expect(out).toContain("Optional peer dependencies");
      expect(out).toContain("react-icons");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should print Tailwind v4 source guidance after adding", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-tw-"));
    try {
      runCli(dir, ["init"]);
      const out = runCli(dir, ["add", "buttons"]);
      expect(out).toContain("Tailwind v4");
      expect(out).toContain("@source");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should generate compact global theme CSS", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-theme-"));
    try {
      const out = runCli(dir, ["theme", "#2563eb", "--dark", "#60a5fa"]);
      const tokenCount = (out.match(/^\s*--zui-/gm) ?? []).length;
      expect(out).toContain("Generated by zentauri-ui theme #2563eb");
      expect(out).toContain("--zui-brand: #2563eb;");
      expect(out).toContain("--zui-brand-dark: #60a5fa;");
      expect(out).toContain("--zui-color-blue: var(--zui-brand);");
      expect(out).toContain("--zui-color-blue-dark: var(--zui-brand-dark);");
      expect(out).not.toContain("--zui-button-default-bg:");
      expect(tokenCount).toBeLessThan(100);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should keep readable dark foreground when default dark brand stays dark", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-theme-dark-"));
    try {
      const out = runCli(dir, ["theme", "#020617"]);
      expect(out).toContain(
        "--zui-brand-dark: color-mix(in oklch, #020617 72%, #ffffff);",
      );
      expect(out).toContain("--zui-brand-fg-dark: #ffffff;");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should write compact theme CSS with a custom selector", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-theme-out-"));
    try {
      const out = runCli(dir, [
        "theme",
        "38bdf8",
        "--selector",
        "[data-theme='zentauri']",
        "--out",
        "src/styles/zentauri-theme.css",
      ]);
      const themePath = join(dir, "src/styles/zentauri-theme.css");
      expect(out).toContain("Wrote ");
      expect(out).toContain("zentauri-theme.css");
      const css = readFileSync(themePath, "utf8");
      expect(css).toContain("[data-theme='zentauri'] {");
      expect(css).toContain("--zui-brand: #38bdf8;");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("should not error when re-adding a component (existing files)", () => {
    const dir = mkdtempSync(join(tmpdir(), "zentauri-cli-reAdd-"));
    try {
      runCli(dir, ["init"]);
      runCli(dir, ["add", "buttons"]);
      // Second add over existing files must succeed and keep the design-system.
      expect(() => runCli(dir, ["add", "buttons"])).not.toThrow();
      expect(
        existsSync(join(dir, "src/components/design-system/button.ts")),
      ).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
