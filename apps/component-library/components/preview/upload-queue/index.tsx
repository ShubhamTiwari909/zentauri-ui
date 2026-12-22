import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import CodeHighlight from "@/components/CodeHighlight";
import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";
import { Section } from "@/components/common/Section";
import { PreviewPageShell } from "@/components/common/preview-page-shell";
import { PreviewApiSection } from "@/components/preview/api-section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import { UploadQueueDemo } from "./demo";

export default function UploadQueuePreviewPage({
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
        <h2 className="text-xl font-semibold">Try a batch</h2>
        <p>
          Choose three files to see two transfers start and one wait. Select
          Fail next transfer before adding a file to try recovery. The demo
          simulates uploads locally.
        </p>
        <PreviewCodeShowcase
          code={readFileSync(
            join(process.cwd(), "components/preview/upload-queue/demo.tsx"),
            "utf8",
          )}
        >
          <UploadQueueDemo />
        </PreviewCodeShowcase>
        <Link
          className="underline underline-offset-4"
          href="/preview/recipes/file-manager"
        >
          Try the File Manager recipe
        </Link>
      </Section>
      <Section variant="themed-panel" className="space-y-3">
        <h2 className="text-xl font-semibold">Install Upload Queue</h2>
        <CodeHighlight
          language="bash"
          codeString="pnpm dlx @zentauri-ui/zentauri-components add upload-queue"
        />
      </Section>
      <PreviewApiSection slug="upload-queue" />
      <PreviewSeoDoc doc={seo} />
    </PreviewPageShell>
  );
}
