import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { cssVariableReferences } from "@/components/css-variables/reference-data";
import type { CssVariableReference } from "@/components/css-variables/reference-types";
import { componentsData } from "@/components/introduction/data";
import TokenReferencePage from "@/components/preview/tokens";
import { sidebarComponentGroups } from "@/components/sidebar/sidebar-data";
import { getPreviewSeo } from "@/lib/preview-seo-registry";
import { searchEntries } from "../../../packages/components/cli/index.mjs";
import registry from "../../../packages/components/cli/registry.json";
import { readTsupList } from "../../../packages/components/scripts/tsup-entries.mjs";
import { getComponentProps } from "./props-data";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

// Render portal content inline so preview routes can be inspected in jsdom.
vi.mock("react-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-dom")>()),
  createPortal: (children: ReactNode) => children,
}));

vi.mock("@/components/CodeHighlight", () => ({
  default: ({ codeString }: { codeString: string }) => (
    <pre data-rollout-code>{codeString}</pre>
  ),
}));

// Inspect the live output and example together without hydrating every demo.
vi.mock("@/components/code-showcase/PreviewCodeShowcase", () => ({
  default: ({ children, code }: { children: ReactNode; code: string }) => (
    <>
      <div data-preview-demo>{children}</div>
      <pre data-rollout-example>{code}</pre>
    </>
  ),
}));

const uiSource = resolve(__dirname, "../../../packages/components/src/ui");

const publicUi = new Set([
  ...readTsupList("uiComponentNames"),
  ...readTsupList("uiAnimatedComponentNames"),
]);

const uiSlugs = new Set([
  ...publicUi,
  ...readdirSync(uiSource, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        (existsSync(resolve(uiSource, entry.name, "index.ts")) ||
          existsSync(resolve(uiSource, entry.name, "animated/index.ts"))),
    )
    .map((entry) => entry.name),
]);

// Typography has its own preview catalog. Permission is a package-only entry.
const slugs = [...uiSlugs, "permission"]
  .filter((slug) => slug !== "typography")
  .sort();

const catalog = new Set(componentsData.map(({ href }) => href));
const sidebar = new Set(
  sidebarComponentGroups.flatMap(({ items }) => items.map(({ href }) => href)),
);
const tokenReferences: Readonly<Partial<Record<string, CssVariableReference>>> =
  cssVariableReferences;

function hasNonemptyDemo(page: Document) {
  return Array.from(page.querySelectorAll("[data-preview-demo]")).some(
    (demo) => demo.childElementCount > 0 || Boolean(demo.textContent?.trim()),
  );
}

function hasUsageExample(page: Document, packageImport: string) {
  return (
    Array.from(page.querySelectorAll("[data-rollout-example]")).some(
      (example) => Boolean(example.textContent?.trim()),
    ) ||
    Array.from(page.querySelectorAll("[data-rollout-code]")).some((example) => {
      const paths = example.textContent?.matchAll(/["']([^"']+)["']/g) ?? [];
      return Array.from(paths).some(
        ([, path]) =>
          path === packageImport || path === `${packageImport}/animated`,
      );
    })
  );
}

it("covers each public component across the catalog, sidebar, Tokens, preview, and CLI", async () => {
  const failures: string[] = [];
  const parser = new DOMParser();
  vi.mocked(usePathname).mockReturnValue("/preview/tokens");
  const tokensPage = parser.parseFromString(
    renderToStaticMarkup(<TokenReferencePage seo={getPreviewSeo("tokens")} />),
    "text/html",
  );
  const tokenLinks = new Set(
    Array.from(tokensPage.querySelectorAll("a"), (link) =>
      link.getAttribute("href"),
    ),
  );

  for (const slug of slugs) {
    const issues: string[] = [];
    const href = `/preview/components/${slug}`;
    const themeable = slug !== "permission";
    const tokens = tokenReferences[slug];
    const tokenHeading = `zui-css-variables-${slug}`;

    if (uiSlugs.has(slug) && !publicUi.has(slug)) issues.push("tsup UI entry");
    if (uiSlugs.has(slug) && !registry.components.includes(slug))
      issues.push("CLI registry entry");
    if (!catalog.has(href)) issues.push("catalog card");
    if (!sidebar.has(href)) issues.push("sidebar item");
    if (
      themeable &&
      (!tokens ||
        tokens.lightVariables.length + tokens.darkVariableCount === 0 ||
        !tokenLinks.has(`${href}#${tokenHeading}`))
    ) {
      issues.push("Tokens reference");
    }

    const [result] = searchEntries(slug, registry);
    if (
      result?.name !== slug ||
      result.kind !== "component" ||
      !result.description?.trim() ||
      !result.tasks.some((task: string) => task.trim()) ||
      !result.packageImport ||
      !result.example?.includes(result.packageImport) ||
      (uiSlugs.has(slug) && !result.addCommand)
    ) {
      issues.push("CLI search and usage example");
    }
    if (
      !getComponentProps(slug)?.subcomponents.some(
        ({ props }) => props.length > 0,
      )
    ) {
      issues.push("CLI prop metadata");
    }

    if (
      !existsSync(
        resolve(__dirname, "../app/preview/components", slug, "page.tsx"),
      )
    ) {
      issues.push("preview route");
    } else {
      try {
        vi.mocked(usePathname).mockReturnValue(href);
        const { default: Page }: { default: ComponentType } = await import(
          `../app/preview/components/${slug}/page.tsx`
        );
        const page = parser.parseFromString(
          renderToStaticMarkup(<Page />),
          "text/html",
        );
        if (themeable && tokens && !page.getElementById(tokenHeading)) {
          issues.push("Tokens link target on preview page");
        }
        if (!hasNonemptyDemo(page)) issues.push("live demo");
        const packageImport =
          result?.name === slug && result.packageImport
            ? result.packageImport
            : `@zentauri-ui/zentauri-components/ui/${slug}`;
        if (!hasUsageExample(page, packageImport))
          issues.push("copyable usage example");
      } catch (error) {
        issues.push(
          `preview render failed (${error instanceof Error ? error.message : String(error)})`,
        );
      }
    }

    if (issues.length) failures.push(`${slug}: ${issues.join(", ")}`);
  }

  expect(
    failures,
    "Incomplete component rollouts. Use PreviewCodeShowcase or mark a standalone live demo with data-preview-demo.",
  ).toEqual([]);
}, 60_000);
