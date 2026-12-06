import type { ReactNode } from "react";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

export function InteractionPreview({
  seo,
  example,
  instruction,
  children,
  api,
}: {
  seo: PreviewSeoDocument;
  example: string;
  instruction: string;
  children: ReactNode;
  api: ReactNode;
}) {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section
        variant="themed-panel"
        className="space-y-4"
        aria-labelledby="interaction-example-heading"
      >
        <h2 id="interaction-example-heading" className="text-2xl font-semibold">
          Interactive example
        </h2>
        <p className="text-sm">{instruction}</p>
        <PreviewCodeShowcase code={example}>
          <div className="mx-auto w-full max-w-lg">{children}</div>
        </PreviewCodeShowcase>
      </Section>
      {api}
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
