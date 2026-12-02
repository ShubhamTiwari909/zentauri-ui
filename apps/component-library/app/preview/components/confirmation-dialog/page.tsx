import ConfirmationDialogPreviewPage from "@/components/preview/confirmation-dialog";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("confirmation-dialog");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ConfirmationDialogPreviewRoute() {
  return <ConfirmationDialogPreviewPage seo={seo} />;
}
