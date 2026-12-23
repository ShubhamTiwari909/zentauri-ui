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
import { AvailabilityPickerDemo } from "./demo";

export default function AvailabilityPickerPreviewPage({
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
        <h2 className="text-xl font-semibold">Choose a consultation</h2>
        <p>
          Select a time and change the viewing zone. The same slot stays
          selected. Use Mark unavailable to simulate another person booking it.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(
              process.cwd(),
              "components/preview/availability-picker/demo.tsx",
            ),
            "utf8",
          )}
        >
          <AvailabilityPickerDemo />
        </PreviewCodeShowcase>
      </Section>
      <Section variant="themed-panel" className="space-y-3">
        <h2 className="text-xl font-semibold">Install Availability Picker</h2>
        <CodeHighlight
          language="bash"
          codeString="pnpm dlx @zentauri-ui/zentauri-components add availability-picker"
        />
      </Section>
      <PreviewApiSection slug="availability-picker" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
