import ReactionBarPreview from "@/components/preview/reaction-bar";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("reaction-bar");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ReactionBarRoute() {
  return <ReactionBarPreview seo={seo} />;
}
