import UploadQueuePreviewPage from "@/components/preview/upload-queue";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("upload-queue");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function UploadQueuePreviewRoute() {
  return <UploadQueuePreviewPage seo={seo} />;
}
