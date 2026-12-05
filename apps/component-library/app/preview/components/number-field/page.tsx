import NumberFieldPreviewPage from "@/components/preview/number-field";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("number-field");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function NumberFieldPreviewRoute() {
  return <NumberFieldPreviewPage seo={seo} />;
}
