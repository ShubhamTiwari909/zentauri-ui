import PromptComposerPreviewPage from "@/components/preview/prompt-composer";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("prompt-composer");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function PromptComposerPreviewRoute() {
  return <PromptComposerPreviewPage seo={seo} />;
}
