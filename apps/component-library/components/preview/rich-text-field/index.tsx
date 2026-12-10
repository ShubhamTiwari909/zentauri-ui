import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import { searchExamples } from "../../../../../packages/components/cli/search-examples.mjs";
import { RichTextDemo } from "./rich-text-demo";

export default function RichTextFieldPreview({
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
        <h2 className="text-2xl font-semibold">Issue description</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Format a description, preview it, or copy the JSON you would send to
          your API.
        </p>
        <RichTextDemo />
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">Installation</h2>
        <CodeHighlight
          language="bash"
          codeString={`pnpm add @zentauri-ui/zentauri-components
pnpm add react-icons @tiptap/core@^3.35.2 @tiptap/extension-link@^3.35.2 @tiptap/pm@^3.35.2 @tiptap/react@^3.35.2 @tiptap/starter-kit@^3.35.2 @tiptap/static-renderer@^3.35.2 @tiptap/extension-mathematics@^3.35.2 @tiptap/extension-code-block-lowlight@^3.35.2 katex@^0.16.47 lowlight@^3.3.0

# Or copy the source after initializing the CLI
pnpm dlx @zentauri-ui/zentauri-components add rich-text-field`}
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Include the package or vendored files in your Tailwind v4 source
          paths. Import <code>katex/dist/katex.min.css</code> once in your app
          for equation layout and fonts.
        </p>
      </Section>
      <Section variant="themed-panel" className="space-y-4">
        <h2 className="text-2xl font-semibold">
          Controlled editor and renderer
        </h2>
        <CodeHighlight codeString={searchExamples["rich-text-field"].code} />
      </Section>
      <PreviewApiSection slug="rich-text-field" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
