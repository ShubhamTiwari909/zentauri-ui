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
import { AgendaListDemo } from "./demo";

export default function AgendaListPreviewPage({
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
        <h2 className="text-xl font-semibold">Follow a team handoff</h2>
        <p>
          Change the viewing zone to regroup the same events. Advance the sample
          clock to see the next session start.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(process.cwd(), "components/preview/agenda-list/demo.tsx"),
            "utf8",
          )}
        >
          <AgendaListDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-3">
        <h2 className="text-xl font-semibold">Install Agenda List</h2>
        <CodeHighlight
          language="bash"
          codeString="pnpm dlx @zentauri-ui/zentauri-components add agenda-list"
        />
      </Section>
      <PreviewApiSection slug="agenda-list" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
