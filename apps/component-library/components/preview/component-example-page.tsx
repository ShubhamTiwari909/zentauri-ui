import type { ReactNode } from "react";

import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

export function ComponentExamplePage({
  seo,
  slug,
  title,
  instructions,
  children,
}: {
  seo: PreviewSeoDocument;
  slug: string;
  title: string;
  instructions: string;
  children: ReactNode;
}) {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {instructions}
        </p>
        {children}
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Installation</h2>
        <CodeHighlight
          language="bash"
          codeString={`pnpm add @zentauri-ui/zentauri-components

# Or copy the source after initializing the CLI
pnpm dlx @zentauri-ui/zentauri-components add ${slug}`}
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Add a Tailwind v4 <code>@source</code> directive for the package or
          vendored files relative to your stylesheet.
        </p>
      </Section>
      <PreviewApiSection slug={slug} />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
