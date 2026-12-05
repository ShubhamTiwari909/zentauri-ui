import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

import { EmailTagDemo } from "./components/email-tag-demo";

export default function TagInputPreviewPage({
  seo,
}: {
  seo: PreviewSeoDocument;
}) {
  return (
    <PreviewPageShell>
      <Section variant="hero">
        <PreviewHeroSeoBlock seo={seo} />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Paste email addresses</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Copy the sample and paste it into the field. Correct the invalid
          address and press Enter or select Add.
        </p>
        <EmailTagDemo />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Installation</h2>
        <CodeHighlight
          language="bash"
          codeString={`pnpm add @zentauri-ui/zentauri-components

# Or copy the source after initializing the CLI
pnpm dlx @zentauri-ui/zentauri-components add tag-input`}
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Add a Tailwind v4 <code>@source</code> directive for the package or
          vendored files, using a path relative to your stylesheet.
        </p>
      </Section>
      <PreviewApiSection slug="tag-input" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
