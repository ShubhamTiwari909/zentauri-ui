import CodeHighlight from "@/components/CodeHighlight";
import type { ReactNode } from "react";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SidebarLayout } from "@/components/sidebar/sidebar-layout";
import { sidebarComponentsData } from "@/components/sidebar/sidebar-data";

export function ProductRecipePreview({
  title,
  recipe,
  children,
}: {
  title: string;
  recipe: {
    description: string;
    code: string;
    componentDependencies: string[];
    hookDependencies?: string[];
  };
  children: ReactNode;
}) {
  return (
    <SidebarLayout sideBarContent={sidebarComponentsData}>
      <PreviewPageShell>
        <Section variant="hero">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6">
            {recipe.description}
          </p>
        </Section>
        <Section variant="themed-panel" className="min-w-0">
          <PreviewCodeShowcase code={recipe.code}>
            {children}
          </PreviewCodeShowcase>
        </Section>
        <Section variant="themed-panel" className="space-y-3">
          <h2 className="text-xl font-semibold">Use this recipe</h2>
          <p className="text-sm">
            Copy the source into your app. For source vendoring, install these
            dependencies and update the imports to your configured aliases.
          </p>
          <CodeHighlight
            language="bash"
            codeString={[
              `pnpm dlx @zentauri-ui/zentauri-components add ${recipe.componentDependencies.join(" ")}`,
              recipe.hookDependencies?.length &&
                `pnpm dlx @zentauri-ui/zentauri-components add hook ${recipe.hookDependencies.join(" ")}`,
            ]
              .filter(Boolean)
              .join("\n")}
          />
        </Section>
      </PreviewPageShell>
    </SidebarLayout>
  );
}
