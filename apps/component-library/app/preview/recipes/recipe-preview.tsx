import type { Metadata } from "next";
import type { ReactNode } from "react";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import CodeHighlight from "@/components/CodeHighlight";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SidebarLayout } from "@/components/sidebar/sidebar-layout";
import { sidebarComponentsData } from "@/components/sidebar/sidebar-data";
import { previewSeoMetadataBase } from "@/lib/preview-seo";

type Slug = keyof typeof recipes;

export function recipeMetadata(slug: Slug, title: string): Metadata {
  const { description, docsPath } = recipes[slug];
  return {
    metadataBase: previewSeoMetadataBase,
    title: title + " · Zentauri UI",
    description,
    alternates: {
      canonical: docsPath,
      types: { "text/markdown": docsPath + ".md" },
    },
  };
}

export function RecipePreview({
  slug,
  title,
  hint,
  children,
}: {
  slug: Slug;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  const recipe = recipes[slug];
  return (
    <SidebarLayout sideBarContent={sidebarComponentsData}>
      <PreviewPageShell>
        <Section variant="hero">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl leading-relaxed">{recipe.description}</p>
        </Section>
        <Section variant="themed-panel" className="min-w-0 space-y-4">
          <p className="max-w-3xl text-sm leading-6">{hint}</p>
          <PreviewCodeShowcase code={recipe.code}>
            {children}
          </PreviewCodeShowcase>
        </Section>
        <Section variant="themed-panel" className="min-w-0 space-y-4">
          <h2 className="text-2xl font-semibold">Use this recipe</h2>
          <p className="text-sm">
            Add the editable example to a project with Zentauri installed. To
            copy its dependencies too, initialize the CLI and append{" "}
            <code>--vendor</code>.
          </p>
          <CodeHighlight
            language="bash"
            codeString={`pnpm dlx @zentauri-ui/zentauri-components add recipe ${slug}`}
          />
        </Section>
      </PreviewPageShell>
    </SidebarLayout>
  );
}
