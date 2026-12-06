import SwipeActionsPreview from "@/components/preview/swipe-actions";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("swipe-actions");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function SwipeActionsRoute() {
  return <SwipeActionsPreview seo={seo} />;
}
