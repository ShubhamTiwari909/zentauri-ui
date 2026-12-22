import { readFileSync } from "node:fs";
import { join } from "node:path";
import CodeHighlight from "@/components/CodeHighlight";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import { ValidationSummaryDemo } from "./demo";

export default function ValidationSummaryPreviewPage({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="min-w-0 space-y-4">
        <h2 className="text-xl font-semibold">Review a profile</h2>
        <p>
          Submit the empty form, then use each link to reach the matching field.
          Correct the entries and submit again.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(
              process.cwd(),
              "components/preview/validation-summary/demo.tsx",
            ),
            "utf8",
          )}
        >
          <ValidationSummaryDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-3">
        <h2 className="text-xl font-semibold">Install Validation Summary</h2>
        <CodeHighlight
          language="bash"
          codeString="pnpm dlx @zentauri-ui/zentauri-components add validation-summary"
        />
      </Section>
      <PreviewApiSection slug="validation-summary" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
