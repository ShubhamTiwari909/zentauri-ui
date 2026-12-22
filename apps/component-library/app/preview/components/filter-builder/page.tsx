import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { FilterBuilderDemo } from "@/components/preview/filter-builder/filter-builder-demo";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

const seo = getPreviewSeo("filter-builder");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function FilterBuilderPage() {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="space-y-5">
        <h2 className="text-xl font-semibold">Filter project costs</h2>
        <p>
          Try an inclusive amount range and a due date. Switch between Local and
          Server to compare the same rules. Choose Is empty for projects without
          a due date.
        </p>
        <PreviewCodeShowcase
          code={source(
            "components/preview/filter-builder/filter-builder-demo.tsx",
          )}
        >
          <FilterBuilderDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-xl font-semibold">
          Shared data and server adapter
        </h2>
        <details>
          <summary className="cursor-pointer">
            components/preview/filter-builder/records.ts
          </summary>
          <CodeHighlight
            codeString={source("components/preview/filter-builder/records.ts")}
          />
        </details>
        <details>
          <summary className="cursor-pointer">
            app/api/demo-filters/route.ts
          </summary>
          <CodeHighlight codeString={source("app/api/demo-filters/route.ts")} />
        </details>
      </Section>
      <PreviewApiSection slug="filter-builder" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
