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
import { StreamingResponseDemo } from "./demo";

export default function StreamingResponsePreviewPage({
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
        <h2 className="text-xl font-semibold">Follow a reply</h2>
        <p>
          Replay the local stream and switch between formatted output and the
          original text. Each number links to a source below.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(
              process.cwd(),
              "components/preview/streaming-response/demo.tsx",
            ),
            "utf8",
          )}
        >
          <StreamingResponseDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-3">
        <h2 className="text-xl font-semibold">Install Streaming Response</h2>
        <CodeHighlight
          language="bash"
          codeString="pnpm dlx @zentauri-ui/zentauri-components add streaming-response"
        />
      </Section>
      <PreviewApiSection slug="streaming-response" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
