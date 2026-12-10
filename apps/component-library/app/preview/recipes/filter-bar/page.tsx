import type { Metadata } from "next";
import Link from "next/link";
import FilterableOrders from "@zentauri-ui/zentauri-components/recipes/filter-bar";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";

import CodeHighlight from "@/components/CodeHighlight";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { SidebarLayout } from "@/components/sidebar/sidebar-layout";
import { sidebarComponentsData } from "@/components/sidebar/sidebar-data";
import { previewSeoMetadataBase } from "@/lib/preview-seo";

const recipe = recipes["filter-bar"];

export const metadata: Metadata = {
  metadataBase: previewSeoMetadataBase,
  title: "Filter Bar Recipe · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

export default function FilterBarRecipePage() {
  return (
    <SidebarLayout sideBarContent={sidebarComponentsData}>
      <PreviewPageShell>
        <Section variant="hero">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Filter Bar
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 sm:text-base">
            Filter November orders by date and status. Try an inclusive date
            range, select multiple statuses, and remove individual filters or
            clear them all. Copy the page URL to share the current filters.
          </p>
        </Section>
        <Section variant="themed-panel" className="min-w-0 space-y-4">
          <h2 className="text-2xl font-semibold">Orders</h2>
          <PreviewCodeShowcase code={recipe.code}>
            <FilterableOrders />
          </PreviewCodeShowcase>
        </Section>
        <Section variant="themed-panel" className="space-y-4">
          <h2 className="text-2xl font-semibold">Use this recipe</h2>
          <p className="text-sm">
            The example imports{" "}
            <Link
              className="underline underline-offset-4"
              href="/preview/components/date-picker"
            >
              DatePicker
            </Link>
            ,{" "}
            <Link
              className="underline underline-offset-4"
              href="/preview/components/combobox"
            >
              Combobox
            </Link>
            ,{" "}
            <Link
              className="underline underline-offset-4"
              href="/preview/components/data-table"
            >
              DataTable
            </Link>
            , and Button from the package. If you vendor the components, update
            the imports to your configured local aliases.
          </p>
          <CodeHighlight
            language="bash"
            codeString={`pnpm dlx @zentauri-ui/zentauri-components info filter-bar --json

# Copy the component dependencies after initializing the CLI
pnpm dlx @zentauri-ui/zentauri-components add ${recipe.componentDependencies.join(" ")}
pnpm dlx @zentauri-ui/zentauri-components add hook ${recipe.hookDependencies.join(" ")}`}
          />
        </Section>
      </PreviewPageShell>
    </SidebarLayout>
  );
}
