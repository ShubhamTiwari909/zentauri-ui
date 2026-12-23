import DateTimePickerPreviewPage from "@/components/preview/date-time-picker";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("date-time-picker");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function DateTimePickerPreviewRoute() {
  return <DateTimePickerPreviewPage seo={seo} />;
}
