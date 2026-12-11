import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { FilterBuilderDemo } from "@/components/preview/filter-builder/filter-builder-demo";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";
import { searchExamples } from "../../../../../../packages/components/cli/search-examples.mjs";

const seo = getPreviewSeo("filter-builder");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function FilterBuilderPage() {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="space-y-5">
        <h2 className="text-xl font-semibold">Filter issues</h2>
        <FilterBuilderDemo />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-xl font-semibold">Controlled filters</h2>
        <CodeHighlight codeString={searchExamples["filter-builder"].code} />
      </Section>
      <PreviewApiSection slug="filter-builder" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
