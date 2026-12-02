import TagInputPreviewPage from "@/components/preview/tag-input";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("tag-input");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function TagInputPreviewRoute() {
  return <TagInputPreviewPage seo={seo} />;
}
