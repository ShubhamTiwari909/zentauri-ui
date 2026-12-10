import type { ReactNode } from "react";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

export function ProductPatternPreview({
  seo,
  code,
  children,
  slug,
}: {
  seo: PreviewSeoDocument;
  code: string;
  children: ReactNode;
  slug?: string;
}) {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="min-w-0">
        <PreviewCodeShowcase code={code}>{children}</PreviewCodeShowcase>
      </Section>
      {slug && <PreviewApiSection slug={slug} />}
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
