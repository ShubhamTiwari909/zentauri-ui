import "katex/dist/katex.min.css";
import Link from "next/link";
import type { Metadata } from "next";
import IssueTriage from "@zentauri-ui/zentauri-components/recipes/issue-triage";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SidebarLayout } from "@/components/sidebar/sidebar-layout";
import { sidebarComponentsData } from "@/components/sidebar/sidebar-data";
import { previewSeoMetadataBase } from "@/lib/preview-seo";

const recipe = recipes["issue-triage"];

export const metadata: Metadata = {
  metadataBase: previewSeoMetadataBase,
  title: "Issue Triage · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

export default function IssueTriagePage() {
  return (
    <SidebarLayout sideBarContent={sidebarComponentsData}>
      <PreviewPageShell>
        <section className="max-w-2xl space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Issue Triage
          </h1>
          <p className="leading-relaxed">{recipe.description}</p>
        </section>
        <Section variant="themed-panel" className="min-w-0 space-y-4">
          <p className="text-sm">
            Saved views and edits live in this browser. The URL shares the
            filter rules and layout. Copy the{" "}
            <Link className="underline" href="/preview/recipes/detail-panel">
              Detail Panel
            </Link>{" "}
            example into a sibling <code>detail-panel.tsx</code> file when using
            the recipe.
          </p>
          <PreviewCodeShowcase code={recipe.code}>
            <IssueTriage />
          </PreviewCodeShowcase>
        </Section>
      </PreviewPageShell>
    </SidebarLayout>
  );
}
