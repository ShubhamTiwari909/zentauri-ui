import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { componentsData } from "@/components/introduction/data";
import { CssVariableReferenceSection } from "./reference-section";
import { cssVariableReferences } from "./reference-data";
import { glassCardCssVariables } from "./data/glass-card";

vi.mock("@/components/CodeHighlight", () => ({
  default: ({ codeString }: { codeString: string }) => (
    <pre data-testid="css-code">{codeString}</pre>
  ),
}));

it("reports omitted dark overrides even when the inventory includes every token", () => {
  render(
    <CssVariableReferenceSection canonicalPath="/preview/components/glass-card" />,
  );
  const code = screen.getByTestId("css-code").textContent!;
  expect(glassCardCssVariables.darkVariableCount).toBe(
    glassCardCssVariables.lightVariables.length,
  );
  expect(code.match(/--zui-glass-card-[\w-]+-dark:/g)).toHaveLength(2);
  expect(code).toContain("...same variables with -dark at the end");
  expect(screen.getByText("44 variables")).toBeInTheDocument();
});

it("renders an explicit typography reference independently of the canonical route", () => {
  render(
    <CssVariableReferenceSection
      canonicalPath="/preview/typography"
      referenceSlug="typography"
    />,
  );
  expect(screen.getByTestId("css-code")).toHaveTextContent(
    "--zui-typography-font-body",
  );
});

it("includes a CSS variable reference for every themeable catalog component", () => {
  const catalogPaths = componentsData
    .map(({ href }) => href)
    .filter((href) => href !== "/preview/components/permission")
    .sort();
  const referencePaths = Object.keys(cssVariableReferences)
    .filter((slug) => slug !== "typography" && slug !== "activity-heatmap")
    .map((slug) => `/preview/components/${slug}`)
    .sort();

  expect(referencePaths).toEqual(catalogPaths);
  const { container } = render(
    <CssVariableReferenceSection canonicalPath="/preview/charts/activity-heatmap" />,
  );
  expect(
    container.querySelector("#zui-css-variables-activity-heatmap"),
  ).toHaveTextContent("Activity Heatmap CSS variables");
});

it("renders component variables and their dark overrides from the design system", () => {
  render(
    <CssVariableReferenceSection canonicalPath="/preview/components/relative-time" />,
  );

  expect(
    screen.getByRole("heading", { name: "Relative Time CSS variables" }),
  ).toHaveAttribute("id", "zui-css-variables-relative-time");
  const code = screen.getByTestId("css-code").textContent;
  expect(code).toContain(
    "--zui-relative-time-badge-bg: var(--zui-surface-muted,oklch(92.9% 0.013 255.508));",
  );
  expect(code).toContain("--zui-relative-time-default-bg-dark: transparent;");
  expect(code).not.toContain("--zui-border:");
});
