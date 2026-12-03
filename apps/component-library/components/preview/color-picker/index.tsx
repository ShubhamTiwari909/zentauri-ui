import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

import { ColorPickerDemo } from "./demo";

export default function ColorPickerPreviewPage({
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
        <h2 className="text-2xl font-semibold">Preview a theme color</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Choose a swatch, open the color input, or enter a six-digit hex color
          to update the preview.
        </p>
        <ColorPickerDemo />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Installation</h2>
        <CodeHighlight
          language="bash"
          codeString={`pnpm add @zentauri-ui/zentauri-components

# Or copy the source after initializing the CLI
pnpm dlx @zentauri-ui/zentauri-components add color-picker`}
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Add a Tailwind v4 <code>@source</code> directive for the package or
          vendored files, using a path relative to your stylesheet.
        </p>
      </Section>
      <PreviewApiSection slug="color-picker" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
