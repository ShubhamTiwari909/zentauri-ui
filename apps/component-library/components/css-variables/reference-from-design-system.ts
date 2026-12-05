import { DesignSystem } from "@zentauri-ui/zentauri-components/design-system/facade";
import type { CssVariableReference, CssVariableToken } from "./reference-types";

export function referenceFromDesignSystem(
  slug: string,
  title: string,
  description: string,
): CssVariableReference {
  const component = DesignSystem.getComponent(slug);
  if (!component) throw new Error(`No design tokens registered for ${slug}`);
  const variables = component.variables();
  const toToken = ({
    name,
    fallback,
  }: (typeof variables)[number]): CssVariableToken => [
    name.replace(/^--zui-/, ""),
    fallback,
  ];
  const darkExamples = variables
    .filter(({ theme }) => theme === "dark")
    .map(toToken);

  return {
    title: title + " CSS variables",
    description,
    lightVariables: variables
      .filter(({ theme }) => theme !== "dark")
      .map(toToken),
    darkExamples,
    darkVariableCount: darkExamples.length,
  };
}
