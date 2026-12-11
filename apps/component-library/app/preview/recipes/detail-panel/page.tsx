import type { Metadata } from "next";
import DetailPanelExample from "@zentauri-ui/zentauri-components/recipes/detail-panel";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SidebarLayout } from "@/components/sidebar/sidebar-layout";
import { sidebarComponentsData } from "@/components/sidebar/sidebar-data";
import { previewSeoMetadataBase } from "@/lib/preview-seo";

const recipe = recipes["detail-panel"];

export const metadata: Metadata = {
  metadataBase: previewSeoMetadataBase,
  title: "Detail Panel · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

export default function DetailPanelExamplePage() {
  return (
    <SidebarLayout sideBarContent={sidebarComponentsData}>
      <PreviewPageShell>
        <section className="max-w-2xl space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Detail Panel
          </h1>
          <p className="leading-relaxed">{recipe.description}</p>
        </section>
        <Section variant="themed-panel" className="min-w-0 space-y-4">
          <PreviewCodeShowcase code={recipe.code}>
            <DetailPanelExample />
          </PreviewCodeShowcase>
        </Section>
      </PreviewPageShell>
    </SidebarLayout>
  );
}
