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
import { ResponseActionsDemo } from "./demo";

export default function ResponseActionsPreviewPage({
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
        <h2 className="text-xl font-semibold">Review an answer</h2>
        <p>
          Rate the reply or copy it. Retry starts a simulated response. Stop
          keeps the text received so far.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(process.cwd(), "components/preview/response-actions/demo.tsx"),
            "utf8",
          )}
        >
          <ResponseActionsDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-3">
        <h2 className="text-xl font-semibold">Install Response Actions</h2>
        <CodeHighlight
          language="bash"
          codeString="pnpm dlx @zentauri-ui/zentauri-components add response-actions"
        />
      </Section>
      <PreviewApiSection slug="response-actions" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
